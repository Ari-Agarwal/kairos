import facts from "@/data/college-facts.json";
import { CLIMATE, REGION, settingOf, sizeOf } from "./college-match";
import { type Draft, EMPTY_DRAFT } from "./draft";
import { findMajor } from "./majors";
import { buildStarterTimeline, type TimelineEntry } from "./starter-timeline";

// What the student can watch change while they answer. Both are real: a count
// over the same colleges the list is built from, and the actual timeline.

const ROWS = facts.rows as [state: string, size: number, locale: number | null, programs: number][];
export const TOTAL_COLLEGES = ROWS.length;

/** How many colleges have everything they've asked for so far. */
export function collegesThatFit(draft: Draft): number {
  const majors = draft.majors.map((m) => findMajor(m)?.program).filter((p) => p !== undefined);
  const wanted = majors.reduce((mask, p) => mask | (1 << facts.programs.indexOf(p)), 0);
  const climate = CLIMATE[draft.weather];
  return ROWS.filter(([state, size, locale, programs]) =>
    (!draft.regions.length || draft.regions.some((r) => REGION[r]?.includes(state))) &&
    (!climate || climate.includes(state)) &&
    (!draft.sizes.length || draft.sizes.includes(sizeOf({ size }))) &&
    (!draft.settings.length || draft.settings.includes(settingOf({ locale }) ?? "")) &&
    (!wanted || (programs & wanted) !== 0)
  ).length;
}

/** The timeline steps that exist because of something they told us. */
export function personalSteps(draft: Draft, now: Date = new Date()): TimelineEntry[] {
  const generic = new Set(buildStarterTimeline({ ...EMPTY_DRAFT, grade: draft.grade }, now).map((e) => e.title));
  return buildStarterTimeline(draft, now).filter((e) => !generic.has(e.title));
}
