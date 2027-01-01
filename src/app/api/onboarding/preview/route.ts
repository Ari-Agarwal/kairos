import { NextResponse } from "next/server";
import { checkRateLimitMemory } from "@/lib/rate-limit";
import { isTrustedOrigin } from "@/lib/origin-check";
import { ValidationError } from "@/lib/validate";
import { readDraft } from "@/lib/onboarding/read-request";
import { buildResult } from "@/lib/onboarding/result";

// Public: lets a visitor see their list or timeline before signing up. Costs
// nothing to serve (no AI, no database) and stores nothing.
export async function POST(req: Request) {
  if (!isTrustedOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  // Generous, because a whole classroom can share one address.
  if (!checkRateLimitMemory(`onboarding-preview:${ip}`, 120, 60_000).ok) {
    return NextResponse.json({ error: "Lots of people are trying this at once. Wait a minute, then try again." }, { status: 429 });
  }
  try {
    const { draft } = await readDraft(req);
    return NextResponse.json(buildResult(draft));
  } catch (err) {
    if (err instanceof ValidationError) return NextResponse.json({ error: err.message }, { status: 400 });
    console.error("onboarding preview failed:", err);
    return NextResponse.json({ error: "We couldn't build your results. Your answers are safe, so try again." }, { status: 500 });
  }
}
