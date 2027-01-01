import type { Student } from "./college-match";

/** The profiles columns the match engine reads. */
export interface ProfileRow {
  unweighted_gpa: number | null;
  sat_score: number | null;
  act_score: number | null;
  ap_ib_count: number | null;
  intended_major: string[] | null;
  extracurriculars: string[] | null;
  legacy_school: string | null;
  schools_already_considering: string | null;
  geographic_pref: string | null;
  campus_size_pref: string[] | null;
  campus_setting_pref: string[] | null;
  financial_aid_need: boolean | null;
  budget_ceiling: number | null;
}

const REGION_WORDS: [string, RegExp][] = [
  ["Northeast", /north\s?east|new england|east coast/i],
  ["South", /\bsouth\b(?! carolina| dakota)|south\s?east/i],
  ["Midwest", /mid\s?west/i],
  ["West", /\bwest\b(?! virginia| coast)/i],
];
const STATES: Record<string, string> = {
  "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA", "Colorado": "CO",
  "Connecticut": "CT", "Delaware": "DE", "Florida": "FL", "Georgia": "GA", "Hawaii": "HI", "Idaho": "ID",
  "Illinois": "IL", "Indiana": "IN", "Iowa": "IA", "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA",
  "Maine": "ME", "Maryland": "MD", "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS",
  "Missouri": "MO", "Montana": "MT", "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ",
  "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK",
  "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", "Tennessee": "TN",
  "Texas": "TX", "Utah": "UT", "Vermont": "VT", "Virginia": "VA", "Washington": "WA", "West Virginia": "WV",
  "Wisconsin": "WI", "Wyoming": "WY",
};
const WEATHER_WORDS: [string, RegExp][] = [["warm", /warm|sunny/i], ["snowy", /snow/i], ["seasons", /four seasons/i], ["mild", /mild/i]];
const choices = (values: string[] | null) => (values ?? []).filter((v) => v !== "No preference");

// Turns a saved profile into what the engine needs. Location is free text on
// the profile page, so regions and weather are picked out by keyword.
export function studentFromProfile(p: ProfileRow): Student {
  const place = p.geographic_pref ?? "";
  return {
    // 0 is how the app stores "not given" for GPA.
    gpa: p.unweighted_gpa ? Number(p.unweighted_gpa) : null,
    sat: p.sat_score || null,
    act: p.act_score || null,
    apCount: p.ap_ib_count,
    majors: p.intended_major ?? [],
    activities: p.extracurriculars ?? [],
    legacy: p.legacy_school ?? "",
    considering: p.schools_already_considering ?? "",
    weather: WEATHER_WORDS.find(([, pattern]) => pattern.test(place))?.[0] ?? "",
    regions: REGION_WORDS.filter(([, pattern]) => pattern.test(place)).map(([region]) => region),
    states: [
      ...Object.entries(STATES).filter(([name]) => new RegExp(`(?<!west )\\b${name}\\b`, "i").test(place)).map(([, code]) => code),
      ...(/west coast/i.test(place) ? ["CA", "OR", "WA"] : []),
    ],
    sizes: choices(p.campus_size_pref),
    settings: choices(p.campus_setting_pref),
    costMatters: p.financial_aid_need === true || Boolean(p.budget_ceiling),
  };
}
