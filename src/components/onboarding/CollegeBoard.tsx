"use client";

import { useMemo, useRef, useState } from "react";
import { LayoutGroup, motion, MotionConfig } from "framer-motion";
import { Heart } from "lucide-react";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { type Category, type College, type CollegeMatch, rateColleges, studentFromDraft } from "@/lib/onboarding/college-match";
import type { Draft } from "@/lib/onboarding/draft";
import type { Dial } from "@/lib/onboarding/flow";
import NumberDial from "./NumberDial";

const TIERS: { id: Category; label: string; about: string; style: string }[] = [
  { id: "reach", label: "Reach", about: "Hard to get into. Worth a shot.", style: "bg-red-tint text-red" },
  { id: "target", label: "Target", about: "A realistic chance.", style: "bg-amber-tint text-amber-text-on-tint" },
  { id: "safety", label: "Safety", about: "Likely to say yes.", style: "bg-green-tint text-text" },
];
const GPA: Dial = { from: 2, to: 4, step: 0.05, start: 3.3 };
const SAT: Dial = { from: 800, to: 1600, step: 10, start: 1100 };

/** The list, with sliders that rerun the real formula on it. */
export default function CollegeBoard({ matches, colleges, draft, picks, onPick }: {
  matches: CollegeMatch[]; colleges: College[]; draft: Draft; picks: string[]; onPick: (name: string) => void;
}) {
  const [gpa, setGpa] = useState(draft.unweightedGpa);
  const [sat, setSat] = useState(draft.sat);
  const tracked = useRef(false);
  const playing = gpa !== draft.unweightedGpa || sat !== draft.sat;
  const shown = useMemo(
    () => (playing ? rateColleges(studentFromDraft({ ...draft, unweightedGpa: gpa, sat }), colleges) : matches),
    [playing, draft, gpa, sat, colleges, matches]
  );
  const before = new Map(matches.map((m) => [m.name, m.percentage]));

  const play = (set: (value: string) => void) => (value: string) => {
    set(value);
    if (!tracked.current) track("onboarding_odds_played");
    tracked.current = true;
  };

  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", duration: 0.45, bounce: 0.1 }}>
      <section aria-labelledby="what-if" className="mb-8 rounded-2xl bg-amber-tint p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="what-if" className="font-serif text-xl text-text">What if your numbers changed?</h2>
          {playing && (
            <button type="button" onClick={() => { setGpa(draft.unweightedGpa); setSat(draft.sat); }} className="min-h-11 text-sm font-medium text-primary underline">Back to my numbers</button>
          )}
        </div>
        <p className="text-sm text-text-gray">Drag to see the odds move. This is only for trying things out, so your answers stay the same.</p>
        <div className="mt-3 grid gap-x-10 sm:grid-cols-2">
          {([["GPA", GPA, gpa, setGpa, true], ["SAT", SAT, sat, setSat, false]] as const).map(([label, dial, value, set, decimals]) => (
            <div key={label} className="flex items-center gap-4">
              <span className="w-20 shrink-0 text-sm text-text-gray">{label} <span className="font-serif text-lg tabular-nums text-text">{value || "?"}</span></span>
              <NumberDial label={`What-if ${label}`} dial={dial} value={value} decimals={decimals} onChange={play(set)} />
            </div>
          ))}
        </div>
      </section>
      <LayoutGroup>
        <div className="grid gap-6 xl:grid-cols-3">
          {TIERS.map((tier, t) => {
            const rows = shown.filter((m) => m.category === tier.id).sort((a, b) => a.percentage - b.percentage || a.name.localeCompare(b.name));
            return (
              <section key={tier.id} aria-labelledby={`tier-${tier.id}`}>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-text-gray">
                  <h2 id={`tier-${tier.id}`} className={cn("rounded-full px-3 py-1 font-sans font-medium", tier.style)}>{tier.label} <span className="tabular-nums">{rows.length}</span></h2>
                  <p>{tier.about}</p>
                </div>
                {rows.length === 0 && <p className="mt-3 text-sm text-text-gray">{playing ? "Nothing lands here with these numbers." : "Nothing fits here yet. Changing your preferences may help."}</p>}
                <ul className="mt-3 divide-y divide-border">
                  {rows.map((m, i) => {
                    const change = m.percentage - (before.get(m.name) ?? m.percentage);
                    const hearted = picks.includes(m.name);
                    return (
                      <motion.li key={m.name} layout="position" layoutId={m.name}>
                        <div className={cn("flex items-start gap-1 py-3", !playing && "step-in")} style={{ animationDelay: `${(t * 3 + i) * 45}ms`, animationFillMode: "backwards" }}>
                          <button
                            type="button" aria-pressed={hearted} aria-label={`Favorite ${m.name}`} onClick={() => onPick(m.name)}
                            className="-ml-3 -mt-2 flex size-11 shrink-0 items-center justify-center rounded-full text-primary transition-transform duration-150 hover:bg-amber-tint active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:active:scale-100"
                          >
                            <Heart key={String(hearted)} className={cn("size-5", hearted && "pop-in fill-primary")} aria-hidden="true" />
                          </button>
                          <details className="group min-w-0 flex-1">
                            <summary className="flex cursor-pointer list-none items-start justify-between gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                              <span className="min-w-0">
                                <span className="block font-medium leading-snug text-text group-hover:text-primary">{m.name}</span>
                                <span className="text-sm text-text-gray">{m.place}</span>
                              </span>
                              <span className="shrink-0 text-right">
                                <span className="block font-serif text-xl tabular-nums leading-tight text-text"><span className="sr-only">Estimated odds: </span>{m.percentage}%</span>
                                {change !== 0 && <span className="text-sm tabular-nums text-text-gray">{change > 0 ? `+${change}` : `−${-change}`}</span>}
                              </span>
                            </summary>
                            <p className="mt-2 text-sm leading-relaxed text-text-gray">{m.why_text}</p>
                          </details>
                        </div>
                      </motion.li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}
