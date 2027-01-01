import data from "@/data/colleges.json";
import { type College, type CollegeMatch, lookUpNames, matchColleges, studentFromDraft } from "./college-match";
import { type Draft, isUnderclassman, toNumber } from "./draft";
import { buildStarterTimeline, type TimelineEntry } from "./starter-timeline";

// Server only: importing this pulls in the full college dataset.
export const COLLEGES = data.colleges as unknown as College[];

export type OnboardingResult = { kind: "list"; matches: CollegeMatch[]; notFound: string[]; colleges: College[] } | { kind: "timeline"; items: TimelineEntry[] };

export function buildResult(draft: Draft, now: Date = new Date()): OnboardingResult {
  if (isUnderclassman(draft)) return { kind: "timeline", items: buildStarterTimeline(draft, now) };
  const matches = matchColleges(studentFromDraft(draft), COLLEGES);
  const names = new Set(matches.map((m) => m.name));
  // The colleges themselves go along too, so the browser can rerun the same
  // formula when the student plays with their numbers.
  return { kind: "list", matches, notFound: lookUpNames(draft.considering, COLLEGES).missing, colleges: COLLEGES.filter((c) => names.has(c.name)) };
}

const WEATHER_TEXT: Record<string, string> = { warm: "warm all year", mild: "mild", seasons: "four seasons", snowy: "snowy winters" };
const orNull = (text: string) => text.trim() || null;

// Maps onboarding answers onto the existing profiles columns. Age is left out
// on purpose: it's only used to check the student is old enough.
export function profileFields(draft: Draft) {
  const unweighted = toNumber(draft.unweightedGpa);
  const weighted = toNumber(draft.weightedGpa);
  const activities = [...draft.activities, ...draft.sports];
  const interests = [[...draft.interests, ...draft.hobbies].join(", "), draft.interestsNote.trim(), draft.schoolNote.trim() && `About school: ${draft.schoolNote.trim()}`].filter(Boolean);
  const place = [draft.regions.join(" or "), WEATHER_TEXT[draft.weather] && `weather: ${WEATHER_TEXT[draft.weather]}`].filter(Boolean);
  return {
    display_name: orNull(draft.fullName),
    grade_level: draft.grade,
    // GPA columns can't be empty; 0 is the app's existing "not given" value.
    unweighted_gpa: unweighted ?? 0,
    weighted_gpa: weighted ?? unweighted ?? 0,
    intended_major: draft.majors,
    interests: interests.join(". ") || null,
    current_school: "Not specified",
    extracurriculars: activities.length ? activities : null,
    sat_score: toNumber(draft.sat),
    act_score: toNumber(draft.act),
    ap_ib_count: toNumber(draft.apCount),
    career_goals: orNull(draft.goal),
    legacy_school: orNull(draft.legacy),
    schools_already_considering: orNull(draft.considering),
    geographic_pref: place.join("; ") || null,
    campus_size_pref: draft.sizes.length ? draft.sizes : null,
    campus_setting_pref: draft.settings.length ? draft.settings : null,
    financial_aid_need: draft.costMatters ? draft.costMatters === "yes" : null,
  };
}
