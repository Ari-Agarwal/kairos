"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardList, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { GRADES, isUnderclassman } from "@/lib/onboarding/draft";
import { applyAnswer, firstName, firstProblem, getChatItems, getSteps, isTooYoung, MIN_AGE } from "@/lib/onboarding/flow";
import type { OnboardingResult } from "@/lib/onboarding/result";
import { clearSession, loadSession, type Mode, NEW_SESSION, saveSession, type Session } from "@/lib/onboarding/storage";
import KaiScene from "./KaiScene";
import type { Answer } from "./QuestionField";
import Results from "./Results";
import StepChat from "./StepChat";
import StepForm from "./StepForm";

const MODES: { id: Mode; icon: typeof ClipboardList; title: string; why: string }[] = [
  { id: "form", icon: ClipboardList, title: "Form", why: "See a few questions at once and move quickly. Best if you like to get things done." },
  { id: "chat", icon: MessageCircle, title: "Chat", why: "Kai asks one thing at a time. Best if forms make your eyes glaze over." },
];

// Long enough to read what's happening; the real work takes milliseconds.
const MIN_LOADING_MS = 1400;

type Outcome = { state: "idle" } | { state: "loading" } | { state: "error"; message: string } | { state: "ready"; result: OnboardingResult };

function startingSession(): Session {
  const saved = loadSession() ?? NEW_SESSION;
  const params = new URLSearchParams(window.location.search);
  const ref = params.get("ref")?.trim().slice(0, 32);
  const session = ref ? { ...saved, refCode: ref } : saved;
  // The landing page lets them tap a grade to get going.
  const grade = GRADES.find((g) => g === params.get("grade"));
  if (!grade || grade === session.draft.grade) return session;
  return { ...session, draft: applyAnswer(session.draft, "grade", grade), stepId: "about", question: 0, finished: false };
}

async function post(path: string, body: unknown): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("You seem to be offline. Your answers are saved on this device, so try again when you're back.");
  }
  const data: unknown = await res.json().catch(() => null);
  if (res.ok && data) return data;
  const message = typeof data === "object" && data !== null && "error" in data && typeof data.error === "string" ? data.error : null;
  throw new Error(message ?? "Something went wrong on our side. Your answers are safe, so try again.");
}

export default function OnboardingFlow({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [session, setSession] = useState<Session>(startingSession);
  const [tooYoung, setTooYoung] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(session.finished ? { state: "loading" } : { state: "idle" });
  const [returning, setReturning] = useState(Boolean(session.mode) && !session.finished && session.stepId !== "about");
  const started = useRef(false);

  const { draft, mode } = session;
  const steps = getSteps(draft);
  const stepIndex = Math.max(0, steps.findIndex((s) => s.id === session.stepId));
  const step = steps[stepIndex];

  useEffect(() => {
    if (!tooYoung) saveSession(session);
  }, [session, tooYoung]);

  // The grade has been used, so a refresh shouldn't apply it again.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("grade")) return;
    url.searchParams.delete("grade");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  useEffect(() => {
    if (mode && !session.finished) track("onboarding_step_viewed", { step: step.id, mode });
  }, [mode, step.id, session.finished]);

  // Signed in: save straight to the account. Otherwise: show the result first.
  const finish = useCallback(async (from: Session) => {
    setOutcome({ state: "loading" });
    const wait = new Promise((resolve) => setTimeout(resolve, MIN_LOADING_MS));
    try {
      if (signedIn) {
        const [saved] = await Promise.all([post("/api/onboarding/complete", { draft: from.draft, refCode: from.refCode }), wait]);
        const { next, existing } = saved as { next: string; existing: boolean };
        clearSession();
        if (!existing) {
          track("onboarding_completed", { mode: from.mode, grade: from.draft.grade });
          fetch("/api/email/welcome", { method: "POST" }).catch(() => {});
        }
        router.replace(next);
        return;
      }
      const [result] = await Promise.all([post("/api/onboarding/preview", { draft: from.draft }), wait]);
      track("onboarding_result_viewed", { mode: from.mode, grade: from.draft.grade });
      const ready = result as OnboardingResult;
      const names = ready.kind === "list" ? ready.matches.map((m) => m.name) : ready.items.map((i) => i.title);
      // Changing answers can drop something they had picked.
      setSession((s) => ({ ...s, resultCount: names.length, draft: { ...s.draft, picks: s.draft.picks.filter((p) => names.includes(p)) } }));
      setOutcome({ state: "ready", result: ready });
    } catch (err) {
      setOutcome({ state: "error", message: err instanceof Error ? err.message : "Something went wrong. Try again." });
    }
  }, [router, signedIn]);

  // Coming back after signing up (or refreshing the result) picks up here.
  useEffect(() => {
    if (!session.finished || started.current) return;
    started.current = true;
    const timer = setTimeout(() => void finish(session), 0);
    return () => { clearTimeout(timer); started.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on arrival
  }, []);

  const answer: Answer = (key, value) => setSession((s) => ({ ...s, draft: applyAnswer(s.draft, key, value) }));
  const goTo = (stepId: string, question = 0) => {
    setReturning(false);
    setSession((s) => ({ ...s, stepId, question }));
  };
  const pickMode = (next: Mode | null) => setSession((s) => ({ ...s, mode: next, question: 0 }));

  function restart() {
    clearSession();
    setSession({ ...NEW_SESSION, refCode: session.refCode });
    setOutcome({ state: "idle" });
    setReturning(false);
  }

  function complete() {
    const problem = firstProblem(draft);
    if (problem) return goTo(steps[problem.step].id);
    const done = { ...session, finished: true };
    started.current = true;
    setSession(done);
    void finish(done);
  }

  function stopIfTooYoung(): boolean {
    if (!isTooYoung(draft)) return false;
    clearSession();
    setSession(NEW_SESSION);
    setTooYoung(true);
    return true;
  }

  const edit = () => {
    setSession((s) => ({ ...s, finished: false, stepId: isUnderclassman(s.draft) ? "interests" : "school", question: 0 }));
    setOutcome({ state: "idle" });
  };

  if (tooYoung) {
    return (
      <Shell>
        <Centered scene="early" title="You're early, and that's a good thing">
          <p>Kairos is for students {MIN_AGE} and older, so we can&apos;t set you up yet. We haven&apos;t kept anything you typed.</p>
          <p className="mt-3">Until then, try lots of things and notice which ones you&apos;d do for fun. That&apos;s the best head start there is.</p>
          <Button asChild size="lg" className="mt-8"><Link href="/">Back to the home page</Link></Button>
        </Centered>
      </Shell>
    );
  }

  if (outcome.state === "ready") {
    return <Shell wide><Results result={outcome.result} draft={draft} onPicks={(picks) => answer("picks", picks)} onEdit={edit} onRestart={restart} /></Shell>;
  }

  if (outcome.state === "loading") {
    const list = !isUnderclassman(draft);
    return (
      <Shell>
        <Centered scene={list ? "search" : "timeline"} title={list ? "Finding colleges" : "Building your timeline"}>
          <p role="status">{list ? "Comparing your answers with more than 1,300 colleges." : "Turning your answers into dates you can use."}</p>
          <div className="mx-auto mt-8 h-2.5 w-64 overflow-hidden rounded-full bg-amber-tint"><div className="onboarding-progress h-full rounded-full bg-primary" /></div>
        </Centered>
      </Shell>
    );
  }

  if (outcome.state === "error") {
    return (
      <Shell>
        <Centered scene="think" title="That didn't work">
          <p role="alert">{outcome.message}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={() => void finish(session)}>Try again</Button>
            <Button size="lg" variant="ghost" onClick={edit}>Check my answers</Button>
          </div>
        </Centered>
      </Shell>
    );
  }

  if (!mode) {
    return (
      <Shell>
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-14">
          <KaiScene scene="choose" className="aspect-[320/300] w-full max-w-xs justify-self-center rounded-2xl lg:max-w-none" />
          <div>
            <h1 className="text-balance font-serif text-3xl text-text sm:text-4xl">How do you want to proceed?</h1>
            <p className="mt-3 text-text-gray">Same questions either way, about three minutes. You can switch whenever you like.</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {MODES.map(({ id, icon: Icon, title, why }) => (
                <button
                  key={id} type="button" onClick={() => pickMode(id)}
                  className="rounded-2xl border border-border bg-card p-5 text-left transition-[transform,border-color,box-shadow] duration-150 hover:scale-[1.02] hover:border-primary hover:shadow-[0_0_0_4px_var(--amber-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:hover:scale-100"
                >
                  <Icon className="size-6 text-primary" aria-hidden="true" />
                  <span className="mt-4 block font-serif text-2xl text-text">{title}</span>
                  <span className="mt-1.5 block text-sm leading-relaxed text-text-gray">{why}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Shell>
    );
  }

  const progress = Math.round((stepIndex / (draft.grade ? Math.max(steps.length, 7) : 8)) * 100);
  const shell = { progress, mode, onSwitch: () => pickMode(mode === "form" ? "chat" : "form") };
  const welcomeBack = returning && (
    <p className="mb-6 rounded-xl bg-amber-tint px-4 py-3 text-sm text-amber-text-on-tint">
      Welcome back{firstName(draft) ? `, ${firstName(draft)}` : ""}. Your answers are right where you left them. <button type="button" onClick={restart} className="font-medium underline">Start over</button>
    </p>
  );

  if (mode === "chat") {
    const items = getChatItems(steps);
    const first = items.findIndex((i) => steps.indexOf(i.step) >= stepIndex);
    const index = Math.min(items.length - 1, Math.max(0, first) + (items[first]?.step.id === step.id ? session.question : 0));
    const jump = (to: number) => {
      const target = items[to];
      goTo(target.step.id, target.step.questions.indexOf(target.question));
    };
    return (
      <Shell {...shell}>
        {welcomeBack}
        <StepChat
          items={items} index={index} draft={draft} onAnswer={answer}
          onNext={() => {
            if (stopIfTooYoung()) return;
            if (index < items.length - 1) jump(index + 1);
            else complete();
          }}
          onBack={() => (index > 0 ? jump(index - 1) : pickMode(null))}
        />
      </Shell>
    );
  }

  return (
    <Shell {...shell}>
      {welcomeBack}
      <StepForm
        key={step.id} step={step} draft={draft} last={stepIndex === steps.length - 1 && Boolean(draft.grade)} onAnswer={answer}
        onNext={() => {
          if (stopIfTooYoung()) return;
          if (stepIndex < steps.length - 1) goTo(steps[stepIndex + 1].id);
          else complete();
        }}
        onBack={() => (stepIndex > 0 ? goTo(steps[stepIndex - 1].id) : pickMode(null))}
      />
    </Shell>
  );
}

function Shell({ children, wide = false, progress, mode, onSwitch }: { children: React.ReactNode; wide?: boolean; progress?: number; mode?: Mode; onSwitch?: () => void }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 bg-bg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
          <Link href="/" className="font-serif text-xl text-primary">Kairos</Link>
          {progress !== undefined && (
            <div role="progressbar" aria-label="Onboarding progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="h-1.5 max-w-sm flex-1 overflow-hidden rounded-full bg-border">
              <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${Math.max(4, progress)}%` }} />
            </div>
          )}
          {onSwitch && <button type="button" onClick={onSwitch} className="text-sm text-text-gray hover:text-text hover:underline">{mode === "form" ? "Switch to chat" : "Switch to form"}</button>}
        </div>
      </header>
      <main className={`mx-auto w-full flex-1 px-5 py-6 sm:px-8 sm:py-10 ${wide ? "max-w-6xl" : "max-w-5xl"}`}>{children}</main>
    </div>
  );
}

function Centered({ scene, title, children }: { scene: "early" | "search" | "timeline" | "think"; title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md py-6 text-center">
      <KaiScene scene={scene} className="mx-auto aspect-[320/300] w-full max-w-72 rounded-2xl" />
      <h1 className="mt-8 text-balance font-serif text-3xl text-text">{title}</h1>
      <div className="mt-3 leading-relaxed text-text-gray">{children}</div>
    </div>
  );
}
