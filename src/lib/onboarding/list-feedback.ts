import { getAnthropic, LIST_FEEDBACK_PROMPT, MODEL } from "@/lib/anthropic";
import { flagAnomalousUsage, logAiUsage } from "@/lib/ai-usage-log";
import type { ListChanges, Student } from "./college-match";

const TIMEOUT_MS = 12_000;
const strings = { type: "array" as const, items: { type: "string" as const } };

const TOOL = {
  name: "change_list",
  description: "Record the changes the student asked for. Leave out anything they didn't mention.",
  input_schema: {
    type: "object" as const,
    properties: {
      regions: { type: "array" as const, items: { type: "string" as const, enum: ["Northeast", "South", "Midwest", "West"] } },
      states: { ...strings, description: "Two-letter codes. Only colleges in these states." },
      avoid_states: { ...strings, description: "Two-letter codes to leave out." },
      sizes: { type: "array" as const, items: { type: "string" as const, enum: ["Small", "Medium", "Large"] } },
      settings: { type: "array" as const, items: { type: "string" as const, enum: ["Urban", "Suburban", "Rural"] } },
      weather: { type: "string" as const, enum: ["warm", "mild", "seasons", "snowy"] },
      cost_matters: { type: "boolean" as const },
      add_colleges: { ...strings, description: "Full names of colleges to include." },
      avoid_colleges: { ...strings, description: "Full names of colleges to leave out." },
      reach_count: { type: "integer" as const }, target_count: { type: "integer" as const }, safety_count: { type: "integer" as const },
    },
  },
};

const list = (value: unknown, max = 20): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").map((v) => v.trim().slice(0, 120)).filter(Boolean).slice(0, max) : [];
const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? Math.round(value) : undefined);

/** Applies the tool's output to a student. Ignores anything malformed. */
export function applyChanges(student: Student, raw: unknown): { student: Student; changes: ListChanges; changed: boolean } {
  const r = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const only = (value: unknown, allowed: string[]) => list(value).filter((v) => allowed.includes(v));
  const codes = (value: unknown) => list(value, 50).map((v) => v.toUpperCase()).filter((v) => /^[A-Z]{2}$/.test(v));
  const regions = only(r.regions, ["Northeast", "South", "Midwest", "West"]);
  const sizes = only(r.sizes, ["Small", "Medium", "Large"]);
  const settings = only(r.settings, ["Urban", "Suburban", "Rural"]);
  const add = list(r.add_colleges);
  const weather = typeof r.weather === "string" && ["warm", "mild", "seasons", "snowy"].includes(r.weather) ? r.weather : null;
  const changes: ListChanges = {
    states: codes(r.states), avoidStates: codes(r.avoid_states), avoidColleges: list(r.avoid_colleges),
    counts: { reach: count(r.reach_count), target: count(r.target_count), safety: count(r.safety_count) },
  };
  const changed = [regions, sizes, settings, add, changes.states!, changes.avoidStates!, changes.avoidColleges!].some((v) => v.length > 0)
    || weather !== null || typeof r.cost_matters === "boolean" || Object.values(changes.counts!).some((v) => v !== undefined);
  return {
    changed, changes,
    student: {
      ...student,
      regions: regions.length ? regions : student.regions,
      sizes: sizes.length ? sizes : student.sizes,
      settings: settings.length ? settings : student.settings,
      weather: weather ?? student.weather,
      costMatters: typeof r.cost_matters === "boolean" ? r.cost_matters : student.costMatters,
      considering: [student.considering, ...add].filter(Boolean).join("; "),
    },
  };
}

// The only AI in list building: reading a typed request such as "fewer schools
// in California". It never picks odds or tiers. Returns null if it can't be
// read in time, and the caller builds the list without it.
export async function readFeedback(feedback: string, currentList: string[], userId: string): Promise<unknown | null> {
  flagAnomalousUsage("matches/feedback", userId);
  const started = Date.now();
  try {
    const response = await getAnthropic().messages.create({
      model: MODEL, max_tokens: 1024, thinking: { type: "disabled" }, output_config: { effort: "low" },
      system: LIST_FEEDBACK_PROMPT,
      messages: [{ role: "user", content: `Current list: ${currentList.join("; ") || "none yet"}\n\nStudent's request: ${feedback}` }],
      tools: [TOOL], tool_choice: { type: "tool", name: TOOL.name },
    }, { timeout: TIMEOUT_MS, maxRetries: 0 });
    logAiUsage("matches/feedback", userId, MODEL, started, response);
    return response.content.find((b) => b.type === "tool_use")?.input ?? null;
  } catch (err) {
    logAiUsage("matches/feedback", userId, MODEL, started, err instanceof Error ? err : new Error(String(err)));
    console.error("matches feedback read failed:", err);
    return null;
  }
}
