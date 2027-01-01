import { rejectScriptTags, ValidationError } from "@/lib/validate";
import { type Draft, parseDraft } from "./draft";
import { firstProblem } from "./flow";

const MAX_BODY = 40_000;

/** Reads and validates a draft from a request. Throws ValidationError with a message safe to show. */
export async function readDraft(req: Request): Promise<{ draft: Draft; refCode: string }> {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new ValidationError("That's more than we can read. Try shorter answers.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ValidationError("We couldn't read your answers. Refresh the page and try again.");
  }
  const source = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const draft = parseDraft(source.draft);
  for (const value of Object.values(draft)) rejectScriptTags(Array.isArray(value) ? value.join(" ") : value, "Your answer");
  const problem = firstProblem(draft);
  if (problem) throw new ValidationError(problem.message);
  return { draft, refCode: typeof source.refCode === "string" ? source.refCode.trim().slice(0, 32) : "" };
}
