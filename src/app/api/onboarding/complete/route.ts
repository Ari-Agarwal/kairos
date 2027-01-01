import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { isTrustedOrigin } from "@/lib/origin-check";
import { ValidationError } from "@/lib/validate";
import { readDraft } from "@/lib/onboarding/read-request";
import { buildResult, profileFields } from "@/lib/onboarding/result";

const VERSION = "onboarding-1";
const UNIQUE_VIOLATION = "23505";

async function findReferrer(code: string, userId: string): Promise<string | null> {
  if (!code) return null;
  try {
    const { data } = await createServiceClient().from("profiles").select("user_id").eq("referral_code", code).maybeSingle();
    return data?.user_id && data.user_id !== userId ? data.user_id : null;
  } catch (err) {
    // Crediting a referral is never worth blocking an account over.
    console.error("onboarding referral lookup failed:", err);
    return null;
  }
}

// Saves onboarding answers and results once the student has an account. Safe
// to call twice: a second call finds the profile and changes nothing.
export async function POST(req: Request) {
  if (!isTrustedOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign up or log in to save this." }, { status: 401 });

  let input;
  try {
    input = await readDraft(req);
  } catch (err) {
    if (err instanceof ValidationError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }
  const { draft, refCode } = input;
  const result = buildResult(draft);
  const next = result.kind === "list" ? "/matches" : "/timeline";

  const { error: profileError } = await supabase.from("profiles").insert({
    user_id: user.id,
    ...profileFields(draft),
    referred_by_user_id: await findReferrer(refCode, user.id),
  });
  if (profileError?.code === UNIQUE_VIOLATION) return NextResponse.json({ ok: true, existing: true, next: "/dashboard" });
  if (profileError) {
    console.error("onboarding profile insert failed:", profileError);
    return NextResponse.json({ error: "We couldn't save your profile. Your answers are still here, so try again." }, { status: 500 });
  }

  // If this second write fails the account is still usable: both pages offer
  // to build their content when they find none.
  const { error: resultError } = result.kind === "list"
    ? await supabase.from("school_matches").insert(result.matches.map((m) => ({
        user_id: user.id, school_name: m.name, category: m.category, percentage: m.percentage, why_text: m.why_text,
        factors: m.factors, confidence: m.confidence, merit_aid_likelihood: m.merit_aid_likelihood, is_active: true, locked: draft.picks.includes(m.name), prompt_version: VERSION,
      })))
    : await supabase.from("timeline_items").insert(result.items.map((item) => ({
        user_id: user.id, ...item, school_tags: [], tier: "free", is_strategic: false, completed: draft.picks.includes(item.title), prompt_version: VERSION,
      })));
  if (resultError) console.error("onboarding result insert failed:", resultError);

  return NextResponse.json({ ok: true, existing: false, next });
}
