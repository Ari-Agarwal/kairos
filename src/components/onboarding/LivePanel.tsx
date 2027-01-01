"use client";

import { useLayoutEffect, useRef } from "react";
import { type Draft, isUnderclassman } from "@/lib/onboarding/draft";
import { collegesThatFit, personalSteps, TOTAL_COLLEGES } from "@/lib/onboarding/live";

/** A number that counts to its new value instead of jumping. */
function CountTo({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  useLayoutEffect(() => {
    const node = ref.current?.firstChild;
    const start = shown.current;
    if (!node || start === value) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { shown.current = value; return; }
    const show = (n: number) => { shown.current = n; node.nodeValue = n.toLocaleString("en-US"); };
    show(start);
    const began = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, now - began) / 450);
      show(Math.round(start + (value - start) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span ref={ref} className="tabular-nums">{value.toLocaleString("en-US")}</span>;
}

const when = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/** What their answers have built so far: a shrinking pool, or a growing plan. */
export default function LivePanel({ draft, className }: { draft: Draft; className?: string }) {
  if (isUnderclassman(draft)) {
    const steps = personalSteps(draft);
    return (
      <div className={className}>
        <div className="rounded-2xl border border-border bg-card p-4">
          <h2 className="font-sans text-sm font-medium text-text">Your plan so far</h2>
          {steps.length === 0 && <p className="mt-1 text-sm text-text-gray">Steps show up here as you answer.</p>}
          <ul className="mt-2 space-y-2">
            {steps.slice(0, 3).map((s) => (
              <li key={s.title} className="pop-in flex gap-2.5 text-sm leading-snug">
                <span className="w-12 shrink-0 text-text-gray">{when(s.due_date)}</span>
                <span className="line-clamp-2 min-w-0 break-words text-text">{s.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }
  const count = collegesThatFit(draft);
  return (
    <div className={className}>
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="font-serif text-3xl leading-none text-primary"><CountTo value={count} /></p>
        <p className="mt-1.5 text-sm leading-snug text-text-gray">
          {count === TOTAL_COLLEGES ? "colleges in the running. Your answers narrow it down."
            : count === 0 ? "No college has all of that, so I'll find the closest ones."
            : `of ${TOTAL_COLLEGES.toLocaleString("en-US")} colleges have what you want so far.`}
        </p>
        <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-amber-tint">
          <div className="h-full origin-left rounded-full bg-primary transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `scaleX(${Math.max(0.01, count / TOTAL_COLLEGES)})` }} />
        </div>
      </div>
    </div>
  );
}

/** The same thing in a few words, for the bar at the bottom of a phone screen. */
export function LiveNote({ draft }: { draft: Draft }) {
  if (!isUnderclassman(draft)) return <><CountTo value={collegesThatFit(draft)} /> colleges fit</>;
  const count = personalSteps(draft).length;
  return count === 0 ? null : <>{count} {count === 1 ? "step" : "steps"} planned</>;
}
