"use client";

import { useEffect, useRef, useState } from "react";
import { Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Draft } from "@/lib/onboarding/draft";
import { type ChatItem, isAnswered, questionError } from "@/lib/onboarding/flow";
import { reactTo } from "@/lib/onboarding/reactions";
import { KaiFace } from "./Kai";
import KaiScene from "./KaiScene";
import LivePanel from "./LivePanel";
import QuestionField, { type Answer } from "./QuestionField";

function answerText({ question }: ChatItem, draft: Draft): string {
  if (!isAnswered(question, draft)) return "Skip this one";
  if (question.kind === "tags") return draft[question.key].join(", ");
  const value = draft[question.key];
  return question.kind === "choice" ? question.options.find((o) => o.value === value)?.label ?? value : value;
}

function KaiSays({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-end gap-2.5">
      <span className="size-9 shrink-0 overflow-hidden rounded-full bg-[var(--scene-leaf)]"><KaiFace className="size-full" /></span>
      <div className="pop-in max-w-[85%] origin-bottom-left space-y-2 rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3 leading-relaxed text-text">{children}</div>
    </div>
  );
}

// The same questions as the form, asked one at a time. It's a script, so every
// reply is instant and nothing can be misunderstood.
export default function StepChat({ items, index, draft, onAnswer, onNext, onBack }: {
  items: ChatItem[]; index: number; draft: Draft; onAnswer: Answer; onNext: () => void; onBack: () => void;
}) {
  const [checkedIndex, setCheckedIndex] = useState(-1);
  const reply = useRef<HTMLFormElement>(null);
  const current = items[index];
  const error = checkedIndex === index ? questionError(current.question, draft) ?? undefined : undefined;

  const moveOn = useRef<ReturnType<typeof setTimeout>>(undefined);
  const picked = () => {
    clearTimeout(moveOn.current);
    moveOn.current = setTimeout(() => reply.current?.requestSubmit(), 350);
  };
  useEffect(() => () => clearTimeout(moveOn.current), [index]);

  useEffect(() => {
    reply.current?.scrollIntoView({ block: "end" });
    // Opening the keyboard by itself is jarring on phones, so only focus with a mouse.
    if (window.matchMedia("(pointer: fine)").matches) reply.current?.querySelector<HTMLElement>("input, textarea, button")?.focus({ preventScroll: true });
  }, [index]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    clearTimeout(moveOn.current);
    if (questionError(current.question, draft)) return setCheckedIndex(index);
    onNext();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="sr-only">Chat with Kai</h1>
      <div className="space-y-4" role="log" aria-label="Conversation with Kai">
        <KaiSays><p>Hi, I&apos;m Kai. I&apos;ll ask a few short questions. Skip anything you&apos;re not sure about.</p></KaiSays>
        {items.slice(0, index + 1).map((item, i) => {
          const reaction = i > 0 ? reactTo(items[i - 1].question.key, draft) : null;
          const opens = i > 0 && items[i - 1].step.id !== item.step.id;
          return (
            <div key={item.question.key} className="space-y-4">
              {opens && <KaiScene scene={item.step.scene} className="ml-11 aspect-[16/9] w-64 max-w-[70%] rounded-2xl" />}
              <KaiSays>
                {reaction && <p>{reaction}</p>}
                {item.intro && <p>{item.intro}</p>}
                <p>{item.question.ask}</p>
                {item.step.note && <p className="text-sm text-text-gray">{item.step.note}</p>}
              </KaiSays>
              {i < index && <p className="ml-auto w-fit max-w-[80%] break-words rounded-2xl rounded-br-md bg-primary px-4 py-3 text-bg">{answerText(item, draft)}</p>}
            </div>
          );
        })}
      </div>
      {current.step.id !== "about" && <LivePanel draft={draft} className="ml-11 mt-4 max-w-sm" />}
      <form ref={reply} onSubmit={submit} noValidate className="mt-6 scroll-mb-4 rounded-2xl border border-border bg-bg p-4 sm:p-5">
        <QuestionField key={current.question.key} question={current.question} draft={draft} error={error} onAnswer={onAnswer} onPicked={picked} bare />
        <div className="mt-4 flex items-center justify-between gap-3">
          <Button type="button" variant="ghost" onClick={onBack}><Undo2 className="mr-1.5 size-4" aria-hidden="true" />{index === 0 ? "Back" : "Undo"}</Button>
          <Button type="submit">{index === items.length - 1 && draft.grade ? "See my results" : !current.question.required && !isAnswered(current.question, draft) ? "Skip" : "Send"}</Button>
        </div>
      </form>
    </div>
  );
}
