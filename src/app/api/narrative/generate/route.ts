import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAnthropic, MODEL, PROMPT_VERSION, NARRATIVE_SYNTHESIS_PROMPT, extractJson } from "@/lib/anthropic";
import { logAiUsage, flagAnomalousUsage } from "@/lib/ai-usage-log";
import { checkRateLimit } from "@/lib/rate-limit";
import { isTrustedOrigin } from "@/lib/origin-check";
import { rejectScriptTags, ValidationError } from "@/lib/validate";
import { containsCrisisLanguage, getCrisisResource } from "@/lib/crisis-check";

export const maxDuration = 60;

// Unlike requireString, an empty answer is allowed here -- questions in this
// flow are optional (a student can skip one they don't have an answer for),
// so only type/length are validated, not presence.
function optionalAnswer(value: unknown, field: string, maxLength: number): string {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") throw new ValidationError(`${field} must be text.`);
  if (value.length > maxLength) throw new ValidationError(`${field} must be ${maxLength} characters or fewer.`);
  return value;
}

const QUESTION_KEYS = ["moment", "revealed", "pattern", "struggle", "differentiator", "direction"] as const;
type QuestionKey = (typeof QUESTION_KEYS)[number];
type Answers = Record<QuestionKey, string>;

interface NarrativeSynthesis {
  throughline: string;
  core_values: string[];
  growth_arc: string;
  differentiator: string;
  essay_angles: { title: string; framing: string }[];
  gaps: string[];
  suggested_activities: string[];
}

export async function POST(req: Request) {
  if (!isTrustedOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!(await checkRateLimit(supabase, `narrative:${user.id}`, 5, 60_000)).ok) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  let answers: Answers;
  let regenFeedback: string | null = null;
  try {
    const body = await req.json();
    const parsed = {} as Answers;
    for (const key of QUESTION_KEYS) {
      const value = optionalAnswer(body?.answers?.[key], `Answer for "${key}"`, 3000);
      rejectScriptTags(value, `Answer for "${key}"`);
      parsed[key] = value;
    }
    if (Object.values(parsed).every((v) => !v.trim())) {
      return NextResponse.json({ error: "Answer at least one question." }, { status: 400 });
    }
    answers = parsed;

    // Optional meta-feedback from the quick-edit regenerate path -- lets a
    // student steer a new synthesis ("too generic," "lean into leadership")
    // even when they haven't changed any of the six answers themselves.
    const rawRegenFeedback = optionalAnswer(body?.regenFeedback, "Feedback", 1000);
    rejectScriptTags(rawRegenFeedback, "Feedback");
    regenFeedback = rawRegenFeedback.trim() || null;
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const crisisResource =
    Object.values(answers).some((v) => containsCrisisLanguage(v)) ||
    (regenFeedback ? containsCrisisLanguage(regenFeedback) : false)
      ? getCrisisResource()
      : null;

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("extracurriculars")
    .eq("user_id", user.id)
    .maybeSingle();
  const existingActivities: string[] = existingProfile?.extracurriculars ?? [];

  const QUESTION_LABELS: Record<QuestionKey, string> = {
    moment: "Formative moment",
    revealed: "What it revealed",
    pattern: "Where the same pattern shows up elsewhere",
    struggle: "A struggle or setback and what changed",
    differentiator: "What they do differently from others with similar interests",
    direction: "Where they want to take this (intended major/future direction)",
  };

  const userMessage = QUESTION_KEYS
    .filter((key) => answers[key].trim())
    .map((key, i) => `${i + 1}. ${QUESTION_LABELS[key]}: ${answers[key]}`)
    .join("\n") + (regenFeedback
      ? `\n\nThe student was asked "what should change about the synthesis?" on a regenerate and said: "${regenFeedback}" -- treat this as a direct correction to the previous synthesis (e.g. if they said "too generic," push for more specific, concrete language) rather than a general steer.`
      : "") + (existingActivities.length > 0
      ? `\n\nThe student's activities list already includes: ${existingActivities.join("; ")}. Do not suggest any of these again in suggested_activities -- only surface something genuinely new.`
      : "");

  flagAnomalousUsage("narrative/generate", user.id);
  const t0 = Date.now();
  let synthesis: NarrativeSynthesis;
  try {
    const response = await getAnthropic().messages.create({
      model: MODEL,
      max_tokens: 2048,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      system: NARRATIVE_SYNTHESIS_PROMPT,
      messages: [{ role: "user", content: userMessage }],
    }, { timeout: 40_000, maxRetries: 0 });
    if (response.stop_reason === "max_tokens") {
      throw new Error("Response truncated at max_tokens for narrative synthesis");
    }
    logAiUsage("narrative/generate", user.id, MODEL, t0, response);
    const text = response.content.find((b) => b.type === "text")?.text ?? "";
    synthesis = extractJson<NarrativeSynthesis>(text);
  } catch (err) {
    logAiUsage("narrative/generate", user.id, MODEL, t0, err instanceof Error ? err : new Error(String(err)));
    console.error("narrative generate failed:", err);
    return NextResponse.json({ error: "Failed to generate your narrative. Please try again." }, { status: 502 });
  }

  const { error: upsertError } = await supabase.from("narrative_profiles").upsert(
    {
      user_id: user.id,
      answers,
      throughline: synthesis.throughline,
      core_values: synthesis.core_values,
      growth_arc: synthesis.growth_arc,
      differentiator: synthesis.differentiator,
      essay_angles: synthesis.essay_angles,
      suggested_activities: synthesis.suggested_activities ?? [],
      updated_at: new Date().toISOString(),
      prompt_version: PROMPT_VERSION,
    },
    { onConflict: "user_id" }
  );

  if (upsertError) {
    console.error("narrative generate upsert failed:", upsertError);
    return NextResponse.json({ error: "Generated but failed to save your narrative." }, { status: 500 });
  }

  return NextResponse.json({ ...synthesis, crisis_resource: crisisResource });
}
