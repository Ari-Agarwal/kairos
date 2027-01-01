"use client";

import { useId, useRef, useState } from "react";
import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { type Draft, type DraftKey, MAX_ITEM, MAX_ITEMS, MAX_TEXT } from "@/lib/onboarding/draft";
import type { Question } from "@/lib/onboarding/flow";
import { iconFor } from "./icons";
import NumberDial from "./NumberDial";
import RegionMap from "./RegionMap";

export type Answer = <K extends DraftKey>(key: K, value: Draft[K]) => void;

const INPUT = "scroll-mb-40 scroll-mt-24 w-full rounded-xl border border-border bg-card px-4 py-3 text-base text-text outline-none transition-colors placeholder:text-text-gray/60 focus:border-primary focus:ring-2 focus:ring-amber-tint aria-[invalid=true]:border-red";

const CHIP = "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition-[transform,background-color,border-color] duration-150 active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

function Tags({ question, value, onChange }: { question: Extract<Question, { kind: "tags" }>; value: string[]; onChange: (v: string[]) => void }) {
  const [custom, setCustom] = useState("");
  const known = new Set(question.groups.flatMap((g) => g.options));
  const added = value.filter((v) => !known.has(v));
  const full = value.length >= MAX_ITEMS;

  const toggle = (item: string) => {
    if (value.includes(item)) onChange(value.filter((v) => v !== item));
    else if (!full) onChange([...value, item]);
  };
  const addCustom = () => {
    const item = custom.trim().slice(0, MAX_ITEM);
    if (!item || full) return;
    // Typing something already offered selects it instead of duplicating it.
    const match = [...known, ...value].find((o) => o.toLowerCase() === item.toLowerCase()) ?? item;
    if (!value.includes(match)) onChange([...value, match]);
    setCustom("");
  };
  const chip = (item: string) => {
    const on = value.includes(item);
    const Icon = on ? Check : iconFor(item);
    return (
      <button
        key={item} type="button" aria-pressed={on} onClick={() => toggle(item)} disabled={full && !on}
        className={cn(CHIP, on ? "border-primary bg-primary text-bg" : "border-border bg-card text-text hover:border-primary disabled:opacity-40")}
      >
        {Icon && <Icon key={String(on)} className={cn("size-4", on ? "pop-in" : "text-primary")} aria-hidden="true" />}
        {item}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {question.key === "regions" && <RegionMap value={value} onToggle={toggle} />}
      {question.groups.map((group, i) => (
        <div key={group.label ?? i}>
          {group.label && <p className="mb-2 text-sm text-text-gray">{group.label}</p>}
          <div className="flex flex-wrap gap-2">
            {group.options.map(chip)}
            {i === question.groups.length - 1 && added.map(chip)}
          </div>
        </div>
      ))}
      {question.addLabel && (
        <div className="flex max-w-sm gap-2">
          <input
            value={custom} maxLength={MAX_ITEM} aria-label={question.addLabel} placeholder={question.addLabel}
            onChange={(e) => setCustom(e.target.value)}
            onBlur={addCustom}
            onKeyDown={(e) => {
              if (e.key === "Enter" && custom.trim()) { e.preventDefault(); addCustom(); }
            }}
            className={cn(INPUT, "py-2 text-sm max-sm:text-base")}
          />
          <button type="button" onClick={addCustom} aria-label="Add" className={cn(CHIP, "border-border bg-card px-3 text-text hover:border-primary")}>
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {full && <p role="status" className="text-sm text-text-gray">That&apos;s the most we can use. Remove one to add another.</p>}
    </div>
  );
}

function Choices({ question, value, onChange, onPicked, name }: {
  question: Extract<Question, { kind: "choice" }>; value: string; onChange: (v: string) => void; onPicked?: () => void; name: string;
}) {
  // Arrow keys also fire clicks on radios, and those are for browsing.
  const tapped = useRef(false);
  const detailed = question.options.some((o) => o.hint);
  return (
    <div className={detailed ? "grid gap-3" : "flex flex-wrap gap-2"}>
      {question.options.map((o) => {
        const on = value === o.value;
        const Icon = iconFor(o.value);
        return (
          <label
            key={o.value}
            onPointerDown={() => { tapped.current = true; }} onKeyDown={() => { tapped.current = false; }}
            className={cn(
              "cursor-pointer border transition-[transform,background-color,border-color] duration-150 active:scale-[0.98] motion-reduce:active:scale-100 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary",
              detailed ? "flex items-start gap-3 rounded-2xl p-4 sm:p-5" : "inline-flex min-h-11 items-center gap-1.5 rounded-full px-5 text-sm",
              on ? (detailed ? "border-primary bg-amber-tint" : "border-primary bg-primary text-bg") : "border-border bg-card text-text hover:border-primary"
            )}
          >
            {/* Clicking an optional answer again clears it. */}
            <input
              type="radio" name={name} value={o.value} checked={on} className="sr-only"
              onChange={() => onChange(o.value)}
              onClick={() => {
                if (on && !question.required) onChange("");
                else if (tapped.current) onPicked?.();
                tapped.current = false;
              }}
            />
            {detailed && (
              <span aria-hidden="true" className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border", on ? "border-primary bg-primary text-bg" : "border-border bg-bg")}>
                {on && <Check className="pop-in size-3" />}
              </span>
            )}
            {!detailed && Icon && <Icon className={cn("size-4", !on && "text-primary")} aria-hidden="true" />}
            <span>
              <span className={detailed ? "block font-medium" : undefined}>{o.label}</span>
              {o.hint && <span className="mt-0.5 block text-sm leading-relaxed text-text-gray">{o.hint}</span>}
            </span>
          </label>
        );
      })}
    </div>
  );
}

/** Renders one question. `bare` drops the visible label, for chat, where Kai has already asked. */
export default function QuestionField({ question, draft, error, onAnswer, onPicked, bare = false }: {
  question: Question; draft: Draft; error?: string; onAnswer: Answer; bare?: boolean;
  /** Called when a choice is tapped, for screens that move on by themselves. */
  onPicked?: () => void;
}) {
  const id = useId();
  const group = question.kind === "tags" || question.kind === "choice";
  const describedBy = [question.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const label = <span className={bare ? "sr-only" : "mb-2 block text-sm font-medium text-text"}>{question.label}</span>;
  const hint = question.hint && <p id={`${id}-hint`} className="mt-2 text-sm text-text-gray">{question.hint}</p>;
  const problem = error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-red">{error}</p>;

  if (group) {
    return (
      <fieldset aria-describedby={describedBy} data-invalid={error ? true : undefined}>
        <legend className="contents">{label}</legend>
        {question.kind === "tags"
          ? <Tags question={question} value={draft[question.key]} onChange={(v) => onAnswer(question.key, v)} />
          : <Choices question={question} value={draft[question.key]} onChange={(v) => onAnswer(question.key, v)} onPicked={onPicked} name={id} />}
        {hint}
        {problem}
      </fieldset>
    );
  }
  const shared = {
    id, value: draft[question.key], placeholder: question.placeholder && `e.g. ${question.placeholder}`,
    "aria-invalid": Boolean(error), "aria-describedby": describedBy, maxLength: question.kind === "number" ? 6 : MAX_TEXT,
  };
  return (
    <div data-invalid={error ? true : undefined}>
      <label htmlFor={id}>{label}</label>
      {question.kind === "longtext" ? (
        <textarea {...shared} rows={3} onChange={(e) => onAnswer(question.key, e.target.value)} className={cn(INPUT, "resize-y")} />
      ) : (
        <div className="flex items-center gap-5">
          <input
            {...shared} type="text" inputMode={question.kind === "number" ? (question.decimals ? "decimal" : "numeric") : undefined}
            autoComplete={question.key === "fullName" ? "name" : "off"}
            onChange={(e) => onAnswer(question.key, e.target.value)}
            className={cn(INPUT, question.kind === "number" && (question.dial ? "w-28 shrink-0 text-center" : "max-w-44"))}
          />
          {question.kind === "number" && question.dial && (
            <NumberDial label={question.label} dial={question.dial} value={draft[question.key]} decimals={question.decimals} onChange={(v) => onAnswer(question.key, v)} />
          )}
        </div>
      )}
      {hint}
      {problem}
    </div>
  );
}
