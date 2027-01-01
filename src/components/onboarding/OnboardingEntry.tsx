"use client";

import dynamic from "next/dynamic";

// Onboarding resumes from what's saved in the browser, which the server can't
// see, so it renders in the browser only.
const OnboardingFlow = dynamic(() => import("./OnboardingFlow"), {
  ssr: false,
  loading: () => <div className="flex flex-1 items-center justify-center p-10 text-text-gray" role="status">Loading…</div>,
});

export default function OnboardingEntry({ signedIn }: { signedIn: boolean }) {
  return <OnboardingFlow signedIn={signedIn} />;
}
