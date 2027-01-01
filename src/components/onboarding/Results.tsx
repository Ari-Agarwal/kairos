"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import type { Draft } from "@/lib/onboarding/draft";
import { firstName } from "@/lib/onboarding/flow";
import type { OnboardingResult } from "@/lib/onboarding/result";
import AppFrame from "./AppFrame";
import CollegeBoard from "./CollegeBoard";
import Confetti from "./Confetti";
import KaiScene from "./KaiScene";
import TimelinePath from "./TimelinePath";

export default function Results({ result, draft, onPicks, onEdit, onRestart }: {
  result: OnboardingResult; draft: Draft; onPicks: (picks: string[]) => void; onEdit: () => void; onRestart: () => void;
}) {
  const name = firstName(draft);
  const { picks } = draft;
  const toggle = (item: string) => {
    if (!picks.includes(item)) track("onboarding_result_picked", { kind: result.kind });
    onPicks(picks.includes(item) ? picks.filter((p) => p !== item) : [...picks, item]);
  };
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);
  const list = result.kind === "list";
  const noun = list ? "list" : "timeline";
  const lowInfo = list && result.matches.every((m) => m.confidence === "low");

  return (
    <div className="pb-8">
      <AppFrame active={list ? "Matches" : "Timeline"}>
        <div className="p-5 sm:p-8">
          <div className="mb-8 flex items-center gap-5">
            <div className="relative shrink-0"><KaiScene scene="celebrate" className="aspect-square w-20 rounded-2xl sm:w-28" /><Confetti /></div>
            <div>
              <h1 ref={heading} tabIndex={-1} className="text-balance font-serif text-2xl text-text outline-none sm:text-4xl">
                {name ? `${name}, here's` : "Here's"} your {list ? "college list" : "timeline"}
              </h1>
              <p className="mt-2 text-text-gray">
                {list
                  ? "The percentages are our estimate of your odds, from federal admissions data since 2018. Heart the ones you like, and tap a name to see why it's here."
                  : "Built from what you told us. It changes as you do."}
              </p>
            </div>
          </div>
          {lowInfo && <p className="mb-6 rounded-xl bg-amber-tint px-4 py-3 text-sm text-amber-text-on-tint">You didn&apos;t add a GPA or test score, so these odds describe an average applicant. <button type="button" onClick={onEdit} className="font-medium underline">Add your numbers</button></p>}
          {result.kind === "list" && result.notFound.length > 0 && (
            <p className="mb-6 break-words rounded-xl bg-amber-tint px-4 py-3 text-sm text-amber-text-on-tint">
              We couldn&apos;t find {result.notFound.join(", ")}. Check the spelling, or add it yourself after you sign up. <button type="button" onClick={onEdit} className="font-medium underline">Change my answers</button>
            </p>
          )}
          {result.kind === "list" ? <CollegeBoard matches={result.matches} colleges={result.colleges} draft={draft} picks={picks} onPick={toggle} /> : <TimelinePath items={result.items} draft={draft} picks={picks} onPick={toggle} />}
        </div>
      </AppFrame>
      <div className="sticky bottom-4 mt-6 flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-lg sm:p-5">
        <div>
          <p className="font-serif text-lg leading-tight text-text sm:text-xl">{picks.length === 0 ? `Like your ${noun}?` : list ? `Keep your ${picks.length === 1 ? "favorite" : `${picks.length} favorites`}?` : `${picks.length} done already. Keep going?`}</p>
          <p className="text-sm text-text-gray max-sm:sr-only">Sign up to save it and use {list ? "deadlines, essay feedback and more" : "career path, scholarships and more"}. It&apos;s free.</p>
        </div>
        <Button asChild size="lg" className="shrink-0"><Link href="/signup" onClick={() => track("onboarding_signup_clicked", { kind: result.kind, picks: picks.length })}>Sign up to save it</Link></Button>
      </div>
      <p className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-text-gray">
        <button type="button" onClick={onEdit} className="hover:text-text hover:underline">Change my answers</button>
        <button type="button" onClick={onRestart} className="hover:text-text hover:underline">Start over</button>
        <Link href="/login" className="hover:text-text hover:underline">I already have an account</Link>
      </p>
    </div>
  );
}
