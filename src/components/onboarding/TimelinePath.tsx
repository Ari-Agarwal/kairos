"use client";

import { Check, ChevronDown } from "lucide-react";
import { motion, MotionConfig } from "framer-motion";
import { cn } from "@/lib/utils";
import { type Draft, GRADES } from "@/lib/onboarding/draft";
import { personalSteps } from "@/lib/onboarding/live";
import { groupByGrade, type TimelineEntry } from "@/lib/onboarding/starter-timeline";
import { KaiFace } from "./Kai";

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** The plan as a path, one school year at a time. Kai stands at the next step. */
export default function TimelinePath({ items, draft, picks, onPick }: { items: TimelineEntry[]; draft: Draft; picks: string[]; onPick: (title: string) => void }) {
  const years = groupByGrade(items, draft.grade);
  const mine = new Set(personalSteps(draft).map((s) => s.title));
  const next = items.find((i) => !picks.includes(i.title))?.title;
  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-4">
        {years.map(({ grade, items: steps }, y) => {
          const done = steps.filter((s) => picks.includes(s.title)).length;
          return (
            // Only the nearest year starts open, so the plan reads as one page and not four.
            <details key={grade} open={y === 0} className="group/year rounded-2xl border border-border bg-bg p-4 sm:p-5">
              <summary className="flex min-h-8 cursor-pointer items-center justify-between gap-4 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <h2 className="font-serif text-xl text-text">{GRADES[grade - 9]} year</h2>
                <span className="flex items-center gap-2 text-sm text-text-gray">{done > 0 ? `${done} of ${steps.length} done` : `${steps.length} ${steps.length === 1 ? "step" : "steps"}`}
                  <ChevronDown className="size-5 transition-transform duration-200 group-open/year:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                </span>
              </summary>
              {y === 0 && <p className="mt-1 text-sm text-text-gray">Already did one of these? Check it off.</p>}
              <ol className="relative ml-4 mt-5 space-y-6 border-l-2 border-amber-tint pl-8">
                {steps.map((item, i) => {
                  const checked = picks.includes(item.title);
                  return (
                    <li key={item.title} className="step-in relative" style={{ animationDelay: `${i * 60}ms`, animationFillMode: "backwards" }}>
                      {y === 0 ? (
                        <button
                          type="button" aria-pressed={checked} aria-label={`Done: ${item.title}`} onClick={() => onPick(item.title)}
                          className="group/check absolute -left-[55px] -top-2 flex size-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <span className={cn("flex size-6 items-center justify-center rounded-full border-2 border-primary transition-colors duration-150", checked ? "bg-primary text-bg" : "bg-card group-hover/check:bg-amber-tint")}>
                            {checked && <Check className="pop-in size-4" aria-hidden="true" />}
                          </span>
                        </button>
                      ) : <span aria-hidden="true" className="absolute -left-[39px] top-1.5 size-3 rounded-full bg-primary" />}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm text-text-gray">{formatDate(item.due_date)}{" "}{mine.has(item.title) && <span className="inline-block whitespace-nowrap font-medium text-primary sm:ml-2">From your answers</span>}</p>
                          <h3 className={cn("break-words font-medium leading-snug text-text", checked && "text-text-gray line-through")}>{item.title}</h3>
                        </div>
                        {item.title === next && (
                          <motion.div layoutId="kai-on-path" transition={{ type: "spring", duration: 0.5, bounce: 0.2 }} aria-hidden="true" className="flex shrink-0 items-center gap-2 text-sm font-medium text-primary"><span className="max-sm:hidden">{done === 0 ? "Start here" : "Next up"}</span><KaiFace className="size-11" /></motion.div>
                        )}
                      </div>
                      {!checked && (
                        <>
                          <p className="mt-1 max-w-prose text-sm leading-relaxed text-text-gray">{item.why_text}</p>
                          <details className="mt-1.5">
                            <summary className="w-fit cursor-pointer rounded text-sm text-primary hover:underline">How to start</summary>
                            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-text">{item.what_to_do.map((w) => <li key={w}>{w}</li>)}</ul>
                          </details>
                        </>
                      )}
                    </li>
                  );
                })}
              </ol>
            </details>
          );
        })}
      </div>
    </MotionConfig>
  );
}
