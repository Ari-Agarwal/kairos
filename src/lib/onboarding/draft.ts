// Everything a student can answer during onboarding, in one plain object.
// Held in the browser until they sign up, then sent once to be saved.

export const GRADES = ["Freshman", "Sophomore", "Junior", "Senior"] as const;
export type Grade = (typeof GRADES)[number];

export interface Draft {
  fullName: string;
  age: string;
  grade: string;
  classOf: string;
  interests: string[];
  hobbies: string[];
  sports: string[];
  activities: string[];
  interestsNote: string;
  knowsMajor: string;
  field: string;
  majors: string[];
  unweightedGpa: string;
  weightedGpa: string;
  apCount: string;
  schoolNote: string;
  goal: string;
  comfort: string;
  legacy: string;
  considering: string;
  weather: string;
  regions: string[];
  sizes: string[];
  settings: string[];
  costMatters: string;
  sat: string;
  act: string;
  /** Colleges they hearted, or timeline steps they have already done. */
  picks: string[];
}

export const EMPTY_DRAFT: Draft = {
  fullName: "", age: "", grade: "", classOf: "",
  interests: [], hobbies: [], sports: [], activities: [], interestsNote: "",
  knowsMajor: "", field: "", majors: [],
  unweightedGpa: "", weightedGpa: "", apCount: "", schoolNote: "", goal: "",
  comfort: "", legacy: "", considering: "",
  weather: "", regions: [], sizes: [], settings: [], costMatters: "",
  sat: "", act: "", picks: [],
};

export type DraftKey = keyof Draft;
export type TextKey = { [K in DraftKey]: Draft[K] extends string ? K : never }[DraftKey];
export type ListKey = Exclude<DraftKey, TextKey>;

export const MAX_TEXT = 500;
export const MAX_ITEM = 80;
export const MAX_ITEMS = 15;

// Turns anything (saved browser data, a request body) into a valid Draft:
// unknown keys dropped, wrong types ignored, lengths capped.
export function parseDraft(value: unknown): Draft {
  const source = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  const draft: Draft = { ...EMPTY_DRAFT };
  for (const key of Object.keys(EMPTY_DRAFT) as DraftKey[]) {
    const raw = source[key];
    if (Array.isArray(EMPTY_DRAFT[key])) {
      const items = Array.isArray(raw) ? raw : [];
      // Picks come from our own lists, where names and counts run longer.
      const [length, count] = key === "picks" ? [120, 30] : [MAX_ITEM, MAX_ITEMS];
      const clean = items
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.trim().slice(0, length))
        .filter(Boolean);
      draft[key as ListKey] = [...new Set(clean)].slice(0, count);
    } else {
      draft[key as TextKey] = typeof raw === "string" ? raw.slice(0, MAX_TEXT) : "";
    }
  }
  return draft;
}

export function toNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d{1,4}(\.\d+)?$/.test(trimmed)) return null;
  return Number(trimmed);
}

export function isUnderclassman(draft: Draft): boolean {
  return draft.grade === "Freshman" || draft.grade === "Sophomore";
}

// Graduation year for a grade. The school year rolls over in July.
export function gradYear(grade: string, now: Date): number {
  const yearsLeft = 3 - Math.max(0, GRADES.indexOf(grade as Grade));
  const schoolYearEnds = now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);
  return schoolYearEnds + yearsLeft;
}
