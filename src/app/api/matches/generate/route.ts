import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canRegenerate, weekStart } from "@/lib/access";
import { checkRateLimit } from "@/lib/rate-limit";
import { isTrustedOrigin } from "@/lib/origin-check";
import { rejectScriptTags, ValidationError } from "@/lib/validate";
import { matchColleges } from "@/lib/onboarding/college-match";
import { applyChanges, readFeedback } from "@/lib/onboarding/list-feedback";
import { COLLEGES } from "@/lib/onboarding/result";
import { studentFromProfile } from "@/lib/onboarding/student-profile";

export const maxDuration = 30;

const VERSION = "engine-1";

// Builds the reach/target/safety list. Schools, tiers and odds come from the
// match engine, so the same profile always gives the same list. AI is used
// only to read what the student typed, and the list doesn't depend on it.
export async function POST(req: Request) {
  if (!isTrustedOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let feedback = "";
  try {
    const body = await req.json().catch(() => ({}));
    if (typeof body?.feedback === "string") feedback = body.feedback.trim();
    if (feedback.length > 1000) {
      return NextResponse.json({ error: "Feedback must be 1000 characters or fewer." }, { status: 400 });
    }
    rejectScriptTags(feedback, "feedback");
  } catch (err) {
    if (err instanceof ValidationError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }

  if (!(await checkRateLimit(supabase, `matches:${user.id}`, 5, 60_000)).ok) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
  }

  const week = weekStart(new Date());
  const [profileRes, regenRes, activeRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("regeneration_log").select("count").eq("user_id", user.id).eq("week_start_date", week).maybeSingle(),
    supabase.from("school_matches").select("id, school_name, locked").eq("user_id", user.id).eq("is_active", true),
  ]);
  if (profileRes.error || activeRes.error) {
    console.error("matches generate load failed:", profileRes.error ?? activeRes.error);
    return NextResponse.json({ error: "We couldn't load your profile. Try again in a moment." }, { status: 500 });
  }
  if (!profileRes.data) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  if (regenRes.error) console.error("matches generate regeneration_log query failed:", regenRes.error);

  const used = regenRes.data?.count ?? 0;
  if (!canRegenerate(used)) {
    return NextResponse.json({ error: "Weekly regeneration limit reached. Try again next week." }, { status: 403 });
  }

  const active: { id: string; school_name: string; locked: boolean | null }[] = activeRes.data ?? [];
  const locked = active.filter((m) => m.locked).map((m) => m.school_name);
  const replaced = active.filter((m) => !m.locked);

  const request = feedback ? await readFeedback(feedback, active.map((m) => m.school_name), user.id) : null;
  const { student, changes, changed } = applyChanges(studentFromProfile(profileRes.data), request);
  // Locked schools stay exactly as they are, so they aren't picked again.
  const matches = matchColleges(student, COLLEGES, { ...changes, avoidColleges: [...(changes.avoidColleges ?? []), ...locked] });
  if (matches.length === 0) {
    return NextResponse.json({ error: "No colleges fit that request. Try asking for something a little broader." }, { status: 422 });
  }

  // New rows go in before old ones are retired: a failed save leaves the
  // student with their old list, never an empty one.
  const { error: insertError } = await supabase.from("school_matches").insert(matches.map((m) => ({
    user_id: user.id, school_name: m.name, category: m.category, percentage: m.percentage, why_text: m.why_text,
    factors: m.factors, confidence: m.confidence, merit_aid_likelihood: m.merit_aid_likelihood, is_active: true, prompt_version: VERSION,
  })));
  if (insertError) {
    console.error("matches generate insert failed:", insertError);
    return NextResponse.json({ error: "We couldn't save your list. Your current one hasn't changed." }, { status: 500 });
  }
  if (replaced.length > 0) {
    const { error } = await supabase.from("school_matches").update({ is_active: false }).in("id", replaced.map((m) => m.id));
    if (error) console.error("matches generate deactivate failed:", error);
  }

  // Getting the same schools back doesn't use up one of the week's tries.
  const before = new Set(replaced.map((m) => m.school_name));
  const same = before.size === matches.length && matches.every((m) => before.has(m.name));
  if (!same) {
    const { error } = await supabase.from("regeneration_log").upsert({ user_id: user.id, week_start_date: week, count: used + 1 });
    if (error) console.error("matches generate regeneration_log upsert failed:", error);
  }

  return NextResponse.json({ ok: true, feedbackApplied: !feedback || changed });
}
