"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Draft, DraftKey } from "@/lib/onboarding/draft";
import { isAnswered, type Step, stepErrors } from "@/lib/onboarding/flow";
import { reactTo } from "@/lib/onboarding/reactions";
import AppFrame from "./AppFrame";
import KaiScene from "./KaiScene";
import KaiStage from "./KaiStage";
import { KaiFace } from "./Kai";
import LivePanel, { LiveNote } from "./LivePanel";
import QuestionField, { type Answer } from "./QuestionField";

export default function StepForm({ step, draft, last, onAnswer, onNext, onBack }: {
  step: Step; draft: Draft; last: boolean; onAnswer: Answer; onNext: () => void; onBack: () => void;
}) {
  const [checked, setChecked] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [touched, setTouched] = useState<DraftKey | null>(null);
  const moveOn = useRef<ReturnType<typeof setTimeout>>(undefined);
  const errors = checked ? stepErrors(step, draft) : {};

  // Each step is a fresh mount (keyed by step id), so start at its heading.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    return () => clearTimeout(moveOn.current);
  }, []);

  const answer: Answer = (key, value) => {
    setTouched(key);
    onAnswer(key, value);
  };
  // A screen with one thing to choose moves on by itself, after Kai has had a
  // moment to react.
  const single = step.questions.length === 1 && step.questions[0].kind === "choice";
  const picked = () => {
    clearTimeout(moveOn.current);
    moveOn.current = setTimeout(() => form.current?.requestSubmit(), 650);
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    clearTimeout(moveOn.current);
    if (Object.keys(stepErrors(step, draft)).length === 0) return onNext();
    setChecked(true);
    requestAnimationFrame(() => {
      form.current?.querySelector<HTMLElement>("[data-invalid] input, [data-invalid] textarea")?.focus();
    });
  }

  if (step.welcome) {
    return (
      <AppFrame active="Home">
        <form onSubmit={submit} className="step-in grid items-center gap-6 p-6 sm:p-10 lg:grid-cols-[1fr_minmax(0,20rem)]">
          <div>
            <p className="text-text-gray">Welcome{draft.fullName.trim() ? `, ${draft.fullName.trim().split(/\s+/)[0]}` : ""}</p>
            <h1 ref={heading} tabIndex={-1} className="mt-1 text-balance font-serif text-3xl text-text outline-none sm:text-4xl">{step.welcome.heading}</h1>
            <p className="mt-4 max-w-md leading-relaxed text-text-gray">{step.welcome.body}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button type="submit" size="lg">{step.welcome.button}</Button>
              <Button type="button" variant="ghost" size="lg" onClick={onBack}>Back</Button>
            </div>
          </div>
          <KaiScene scene={step.scene} className="aspect-[320/300] w-full max-w-xs justify-self-center rounded-2xl max-lg:order-first" />
        </form>
      </AppFrame>
    );
  }

  const reaction = touched && reactTo(touched, draft);
  const optional = step.questions.every((q) => !q.required);
  const empty = step.questions.every((q) => !isAnswered(q, draft));
  return (
    <div className="step-in grid gap-6 lg:grid-cols-[minmax(0,20rem)_1fr] lg:gap-12">
      <aside className="flex flex-wrap items-center gap-4 lg:sticky lg:top-24 lg:block lg:self-start">
        <KaiStage scene={step.scene} draft={draft} beat={reaction ?? ""} className="aspect-square w-28 shrink-0 rounded-2xl sm:w-36 lg:aspect-[320/300] lg:w-full" />
        <p aria-live="polite" className="min-h-14 min-w-0 flex-1 break-words text-sm leading-relaxed text-text lg:mt-4 lg:text-base">
          <span className="font-medium text-primary">Kai:</span> <span key={reaction ?? ""} className="fade-in">{reaction ?? step.kai}</span>
        </p>
        {step.id !== "about" && <LivePanel draft={draft} className="w-full max-lg:hidden lg:mt-4" />}
      </aside>
      <form ref={form} onSubmit={submit} noValidate>
        <h1 ref={heading} tabIndex={-1} className="text-balance font-serif text-3xl text-text outline-none sm:text-4xl">{step.title}</h1>
        {step.blurb && <p className="mt-3 max-w-prose leading-relaxed text-text-gray">{step.blurb}</p>}
        <div className="mt-8 space-y-8">
          {step.questions.map((q) => (
            <QuestionField key={q.key} question={q} draft={draft} error={errors[q.key]} onAnswer={answer} onPicked={single ? picked : undefined} bare={step.questions.length === 1} />
          ))}
        </div>
        {step.note && <p className="mt-6 rounded-xl bg-amber-tint px-4 py-3 text-sm text-amber-text-on-tint">{step.note}</p>}
        <div className="sticky bottom-0 mt-10 border-t border-border bg-bg py-3 lg:py-4">
          {/* On a phone Kai has scrolled away by now, so the reply shows up here. */}
          {reaction && step.questions.length > 1 && (
            <p aria-hidden="true" className="mb-2.5 flex items-center gap-2.5 text-sm leading-snug text-text lg:hidden">
              <KaiFace className="size-8 shrink-0" /><span key={reaction} className="fade-in line-clamp-2 min-w-0 break-words">{reaction}</span>
            </p>
          )}
          <div className="flex items-center justify-between gap-3">
          <Button type="button" variant="ghost" size="lg" onClick={onBack}><ArrowLeft className="mr-1.5 size-4" aria-hidden="true" />Back</Button>
          {step.id !== "about" && <p aria-hidden="true" className="text-center text-sm text-text-gray lg:hidden"><LiveNote draft={draft} /></p>}
          <Button type="submit" size="lg">{last ? "See my results" : optional && empty ? "Skip" : "Next"}</Button>
          </div>
        </div>
      </form>
    </div>
  );
}
