import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OnboardingEntry from "@/components/onboarding/OnboardingEntry";

export const metadata: Metadata = { title: "Get started | Kairos" };

// Open to everyone: students see their list or timeline first and sign up to
// keep it. Anyone who already has a profile goes to the app.
export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile, error } = await supabase.from("profiles").select("user_id").eq("user_id", user.id).maybeSingle();
    if (error) console.error("onboarding profile query failed:", error);
    if (profile) redirect("/dashboard");
  }
  return <OnboardingEntry signedIn={Boolean(user)} />;
}
