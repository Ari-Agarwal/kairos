"use client";

import { useState } from "react";
import type { CrisisResource } from "@/components/CrisisResourceBanner";

export interface EssayAngle {
  title: string;
  framing: string;
}

export interface NarrativeSynthesis {
  throughline: string;
  core_values: string[];
  growth_arc: string;
  differentiator: string;
  essay_angles: EssayAngle[];
  gaps: string[];
  suggested_activities: string[];
  crisis_resource?: CrisisResource | null;
}

const SMALL_BUTTON = "min-h-10 rounded-lg border border-border px-3 text-sm text-text transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50";

// One line up top, then one short topic at a time, so nothing is said twice
// and there's never a wall of text.
export default function NarrativeResult({
  result, addedAngles, addingAngle, onAddAngle, addedActivities, dismissedActivities, addingActivity, onAddActivity, onDismissActivity, onExport, onEdit, onRestart,
}: {
  result: NarrativeSynthesis;
  addedAngles: Record<number, boolean>;
  addingAngle: number | null;
  onAddAngle: (index: number, angle: EssayAngle) => void;
  addedActivities: Record<number, boolean>;
  dismissedActivities: Record<number, boolean>;
  addingActivity: number | null;
  onAddActivity: (index: number, activity: string) => void;
  onDismissActivity: (index: number) => void;
  onExport: () => void;
  onEdit: () => void;
  onRestart: () => void;
}) {
  const activities = result.suggested_activities.map((text, i) => ({ text, i })).filter(({ i }) => !dismissedActivities[i]);
  const sections: { id: string; label: string; body: React.ReactNode }[] = [
    {
      id: "essays", label: "Essay ideas",
      body: (
        <ul className="divide-y divide-border">
          {result.essay_angles.map((a, i) => (
            <li key={a.title} className="py-4 first:pt-0 last:pb-0">
              <p className="font-medium text-text">{a.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-text-gray">{a.framing}</p>
              <button type="button" onClick={() => onAddAngle(i, a)} disabled={addedAngles[i] || addingAngle === i} className={`${SMALL_BUTTON} mt-3`}>
                {addedAngles[i] ? "Added to timeline ✓" : addingAngle === i ? "Adding…" : "Add to timeline"}
              </button>
            </li>
          ))}
        </ul>
      ),
    },
    { id: "different", label: "What sets you apart", body: <p className="leading-relaxed text-text">{result.differentiator}</p> },
    { id: "growth", label: "How you've grown", body: <p className="leading-relaxed text-text">{result.growth_arc}</p> },
    {
      id: "next", label: "Make it stronger",
      body: (
        <div className="space-y-5">
          {result.gaps.length > 0 && <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-text">{result.gaps.map((g) => <li key={g}>{g}</li>)}</ul>}
          {activities.map(({ text, i }) => (
            <div key={text}>
              <p className="text-sm text-text-gray">This sounds like it belongs on your activities list:</p>
              <p className="mt-1 font-medium text-text">{text}</p>
              <div className="mt-3 flex gap-3">
                <button type="button" onClick={() => onAddActivity(i, text)} disabled={addedActivities[i] || addingActivity === i} className={SMALL_BUTTON}>
                  {addedActivities[i] ? "Added to activities ✓" : addingActivity === i ? "Adding…" : "Add it"}
                </button>
                {!addedActivities[i] && <button type="button" onClick={() => onDismissActivity(i)} className="text-sm text-text-gray hover:text-text">No thanks</button>}
              </div>
            </div>
          ))}
        </div>
      ),
    },
  ].filter(({ id }) =>
    id === "essays" ? result.essay_angles.length > 0
      : id === "different" ? Boolean(result.differentiator)
      : id === "growth" ? Boolean(result.growth_arc)
      : result.gaps.length > 0 || activities.length > 0
  );
  const [openId, setOpenId] = useState("essays");
  const open = sections.find((s) => s.id === openId) ?? sections[0];

  return (
    <div>
      <div className="rounded-2xl bg-amber-tint p-6 sm:p-8">
        <h2 className="font-sans text-sm text-text-gray">Your story in one line</h2>
        <p className="mt-2 text-balance font-serif text-2xl leading-snug text-text">{result.throughline}</p>
        <ul aria-label="What you care about" className="mt-5 flex flex-wrap gap-2">
          {result.core_values.map((v) => <li key={v} className="rounded-full bg-card px-3.5 py-1.5 text-sm text-text">{v}</li>)}
        </ul>
      </div>

      {open && (
        <div className="mt-6">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Choose what to read">
            {sections.map((s) => (
              <button
                key={s.id} type="button" aria-pressed={s.id === open.id} onClick={() => setOpenId(s.id)}
                className={`min-h-10 rounded-full border px-4 text-sm transition-colors ${s.id === open.id ? "border-primary bg-primary text-bg" : "border-border bg-card text-text hover:border-primary"}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <section aria-label={open.label} aria-live="polite" className="mt-4 rounded-2xl border border-border bg-card p-5 sm:p-6">{open.body}</section>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <button type="button" onClick={onEdit} className="text-primary hover:text-primary-hover">Change an answer</button>
        <button type="button" onClick={onExport} className="text-primary hover:text-primary-hover">Download as a page</button>
        <button type="button" onClick={onRestart} className="text-text-gray hover:text-text">Start over</button>
      </div>
    </div>
  );
}
