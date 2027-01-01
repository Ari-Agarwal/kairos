import { type Draft, toNumber } from "./draft";
import { findMajor } from "./majors";

// Builds a reach/target/safety list from published admissions data. There is
// no AI and no randomness here: the same answers always give the same list.
// How the odds work is explained for students on /methodology.

export interface College {
  name: string;
  city: string;
  state: string;
  locale: number | null;
  public: boolean;
  size: number;
  rate: number;
  history: (number | null)[];
  sat25: number | null;
  sat75: number | null;
  act25: number | null;
  act75: number | null;
  netPrice: number | null;
  gradRate: number | null;
  cost: number | null;
  debt: number | null;
  earnings: number | null;
  url: string | null;
  womenOnly?: boolean;
  menOnly?: boolean;
  programs: Record<string, number>;
}

export type Category = "reach" | "target" | "safety";

export interface CollegeMatch {
  name: string;
  place: string;
  category: Category;
  percentage: number;
  why_text: string;
  factors: { gpa_comparison: string; course_rigor: string; ec_strength: string; major_fit: string; social_fit: string };
  confidence: "low" | "moderate" | "high";
  merit_aid_likelihood: "low" | "moderate" | "high" | "not applicable";
}

/** What the engine needs to know. Built from an onboarding draft or a saved profile. */
export interface Student {
  gpa: number | null;
  sat: number | null;
  act: number | null;
  apCount: number | null;
  majors: string[];
  activities: string[];
  legacy: string;
  considering: string;
  weather: string;
  regions: string[];
  /** Two-letter codes, when a saved profile names specific states. */
  states?: string[];
  sizes: string[];
  settings: string[];
  costMatters: boolean;
}

/** Changes a student asked for in their own words on the Matches page. */
export interface ListChanges {
  states?: string[];
  avoidStates?: string[];
  avoidColleges?: string[];
  counts?: Partial<Record<Category, number>>;
}

export function studentFromDraft(draft: Draft): Student {
  return {
    gpa: toNumber(draft.unweightedGpa), sat: toNumber(draft.sat), act: toNumber(draft.act), apCount: toNumber(draft.apCount),
    majors: draft.majors, activities: [...draft.activities, ...draft.sports], legacy: draft.legacy, considering: draft.considering,
    weather: draft.weather, regions: draft.regions, sizes: draft.sizes, settings: draft.settings, costMatters: draft.costMatters === "yes",
  };
}

export const REGION: Record<string, string[]> = {
  Northeast: ["CT", "DC", "DE", "MA", "MD", "ME", "NH", "NJ", "NY", "PA", "RI", "VT"],
  South: ["AL", "AR", "FL", "GA", "KY", "LA", "MS", "NC", "OK", "SC", "TN", "TX", "VA", "WV"],
  Midwest: ["IA", "IL", "IN", "KS", "MI", "MN", "MO", "ND", "NE", "OH", "SD", "WI"],
  West: ["AK", "AZ", "CA", "CO", "HI", "ID", "MT", "NM", "NV", "OR", "UT", "WA", "WY"],
};
export const CLIMATE: Record<string, string[]> = {
  warm: ["AL", "AZ", "CA", "FL", "GA", "HI", "LA", "MS", "NM", "NV", "SC", "TX"],
  mild: ["AR", "CA", "DC", "DE", "GA", "KY", "MD", "NC", "OK", "OR", "SC", "TN", "VA", "WA"],
  seasons: ["CO", "CT", "DC", "DE", "IA", "ID", "IL", "IN", "KS", "KY", "MA", "MD", "MI", "MO", "NC", "NE", "NJ", "NY", "OH", "PA", "RI", "TN", "UT", "VA", "WI", "WV"],
  snowy: ["AK", "CO", "MA", "ME", "MI", "MN", "MT", "ND", "NH", "NY", "SD", "UT", "VT", "WI", "WY"],
};
const CLIMATE_LABEL: Record<string, string> = { warm: "warm weather", mild: "mild weather", seasons: "four seasons", snowy: "real winters" };

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const logit = (p: number) => Math.log(p / (1 - p));
const fromLogit = (x: number) => 1 / (1 + Math.exp(-x));
const pct = (rate: number) => (rate < 0.1 ? `${Number((rate * 100).toFixed(1))}%` : `${Math.round(rate * 100)}%`);

// Straight-line lookup between known points.
function interpolate(points: [number, number][], x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    if (x <= x2) return y1 + ((x - x1) / (x2 - x1)) * (y2 - y1);
  }
  return points[points.length - 1][1];
}

// Colleges that don't publish scores get a typical midpoint for their selectivity.
const SAT_BY_RATE: [number, number][] = [[0.04, 1530], [0.1, 1490], [0.2, 1400], [0.35, 1310], [0.5, 1230], [0.7, 1160], [0.85, 1100], [1, 1040]];
// Typical unweighted GPA of admitted students at a given SAT midpoint.
const GPA_BY_SAT: [number, number][] = [[950, 3.0], [1100, 3.35], [1200, 3.55], [1300, 3.72], [1400, 3.85], [1500, 3.93], [1560, 3.96]];

/** The year of the first entry in each college's history (see colleges.json _meta). */
export const FIRST_YEAR = 2018;

export interface RateTrend {
  /** Best estimate of this year's admission rate. */
  expected: number;
  first: number;
  firstYear: number;
  last: number;
  direction: "harder" | "easier" | "steady";
}

// Recent years count more, and half of the recent drift is carried forward, so
// one unusual year can't swing the result.
export function rateTrend(college: College): RateTrend {
  const known = college.history.map((rate, i) => ({ rate, i })).filter((p): p is { rate: number; i: number } => p.rate !== null && p.rate > 0);
  if (known.length < 3) return { expected: clamp(college.rate, 0.01, 0.99), first: college.rate, firstYear: FIRST_YEAR, last: college.rate, direction: "steady" };
  const lastIndex = known[known.length - 1].i;
  let weightSum = 0, mean = 0, meanX = 0;
  const weights = known.map((p) => 0.65 ** (lastIndex - p.i));
  known.forEach((p, k) => { weightSum += weights[k]; mean += weights[k] * p.rate; meanX += weights[k] * p.i; });
  mean /= weightSum;
  meanX /= weightSum;
  let cov = 0, variance = 0;
  known.forEach((p, k) => { cov += weights[k] * (p.i - meanX) * (p.rate - mean); variance += weights[k] * (p.i - meanX) ** 2; });
  const slope = variance > 0 ? cov / variance : 0;
  const first = known[0].rate;
  const last = known[known.length - 1].rate;
  const expected = clamp(mean + slope * (lastIndex - meanX + 0.5), last * 0.7, Math.min(0.99, last * 1.3));
  const change = last - first;
  const big = Math.abs(change) >= 0.05 || (Math.abs(change) / first >= 0.25 && Math.abs(change) >= 0.01);
  return { expected: clamp(expected, 0.01, 0.99), first, firstYear: FIRST_YEAR + known[0].i, last, direction: !big ? "steady" : change < 0 ? "harder" : "easier" };
}

interface Strength {
  gpa: number | null;
  test: number | null;
  rigor: number | null;
  overall: number | null;
  satMid: number;
  typicalGpa: number;
  typicalAps: number;
}

// How the student compares with typical admitted students: 0 is typical,
// +1 is clearly stronger, -1 is clearly weaker.
function strength(student: Student, college: College): Strength {
  const satMid = college.sat25 && college.sat75 ? (college.sat25 + college.sat75) / 2 : interpolate(SAT_BY_RATE, college.rate);
  const satSpread = college.sat25 && college.sat75 ? Math.max(40, (college.sat75 - college.sat25) / 1.35) : 100;
  const typicalGpa = interpolate(GPA_BY_SAT, satMid);
  const gpa = student.gpa !== null ? clamp((student.gpa - typicalGpa) / (0.1 + (4 - typicalGpa) * 0.35), -3, 1.5) : null;
  const scores: number[] = [];
  if (student.sat !== null) scores.push(clamp((student.sat - satMid) / satSpread, -3, 2));
  if (student.act !== null) {
    const actMid = college.act25 && college.act75 ? (college.act25 + college.act75) / 2 : clamp((satMid - 320) / 34, 14, 35);
    scores.push(clamp((student.act - actMid) / (college.act25 && college.act75 ? Math.max(1.5, (college.act75 - college.act25) / 1.35) : 3), -3, 2));
  }
  const test = scores.length ? Math.max(...scores) : null;
  const typicalAps = Math.round(interpolate([[0.05, 8], [0.2, 6], [0.5, 3], [0.8, 1], [1, 0]], college.rate));
  const rigor = student.apCount !== null ? clamp((student.apCount - typicalAps) / 4, -1, 1) : null;
  let total = 0, weight = 0;
  for (const [value, w] of [[gpa, 0.5], [test, 0.4], [rigor, 0.1]] as [number | null, number][]) {
    if (value !== null) { total += value * w; weight += w; }
  }
  // Class count alone says too little to move the odds.
  return { gpa, test, rigor, satMid, typicalGpa, typicalAps, overall: gpa === null && test === null ? null : total / weight };
}

const normalize = (name: string) => name.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").replace(/\b(the|at|of)\b/g, " ").replace(/\s+/g, " ").trim();

const NICKNAMES: Record<string, string> = {
  mit: "Massachusetts Institute of Technology", nyu: "New York University", usc: "University of Southern California",
  ucla: "University of California, Los Angeles", "uc berkeley": "University of California, Berkeley", berkeley: "University of California, Berkeley", cal: "University of California, Berkeley",
  "uc san diego": "University of California, San Diego", ucsd: "University of California, San Diego", "uc davis": "University of California, Davis", "uc irvine": "University of California, Irvine",
  "uc santa barbara": "University of California, Santa Barbara", ucsb: "University of California, Santa Barbara", "georgia tech": "Georgia Institute of Technology",
  cmu: "Carnegie Mellon University", uchicago: "University of Chicago", upenn: "University of Pennsylvania", penn: "University of Pennsylvania", umich: "University of Michigan",
  unc: "University of North Carolina at Chapel Hill", uva: "University of Virginia", ut: "University of Texas at Austin", "ut austin": "University of Texas at Austin",
  asu: "Arizona State University", osu: "Ohio State University", "penn state": "Penn State University", "notre dame": "University of Notre Dame", washu: "Washington University in St Louis", "wash u": "Washington University in St Louis",
  "west point": "United States Military Academy", annapolis: "United States Naval Academy", bu: "Boston University", bc: "Boston College", "cal tech": "Caltech", uiuc: "University of Illinois Urbana-Champaign", "uw madison": "University of Wisconsin-Madison", "university of wisconsin": "University of Wisconsin-Madison", wisconsin: "University of Wisconsin-Madison",
};

/** Finds the colleges a student typed, tolerating nicknames and small differences. */
export function lookUpNames(text: string, colleges: College[]): { found: College[]; missing: string[] } {
  const found: College[] = [];
  const missing: string[] = [];
  for (const part of text.split(/[,;\n]| and (?=[A-Z])/).slice(0, 20)) {
    const raw = part.replace(/\(.*?\)/g, "").replace(/^.*\b(?:legacy at|went to|graduated from|alum(?:ni)? (?:of|from))\b/i, "").trim();
    const wanted = normalize(NICKNAMES[raw.toLowerCase().replace(/\./g, "")] ?? raw);
    if (wanted.length < 3 || /^(n a|none|or none|no|nope|not sure|idk|undecided)$/.test(wanted)) continue;
    const exact = colleges.find((c) => normalize(c.name) === wanted);
    // A partial name like "Purdue" counts only when the college starts with it;
    // the largest campus wins, which is nearly always the one meant.
    const match = exact ?? colleges.filter((c) => normalize(c.name).startsWith(`${wanted} `) || normalize(c.name).startsWith(`university ${wanted}`))
      .sort((a, b) => b.size - a.size || a.name.localeCompare(b.name))[0];
    if (!match) missing.push(raw);
    else if (!found.includes(match)) found.push(match);
  }
  return { found, missing };
}

export const findNamed = (text: string, colleges: College[]): College[] => lookUpNames(text, colleges).found;

export const sizeOf = (c: Pick<College, "size">) => (c.size < 5000 ? "Small" : c.size <= 15000 ? "Medium" : "Large");
export const settingOf = (c: Pick<College, "locale">) => (c.locale === null ? null : c.locale < 20 ? "Urban" : c.locale < 30 ? "Suburban" : "Rural");

export const tierOf = (percent: number): Category => (percent < 35 ? "reach" : percent <= 70 ? "target" : "safety");

interface Scored {
  college: College;
  chance: number;
  category: Category;
  fit: number;
  named: boolean;
  trend: RateTrend;
  strength: Strength;
  legacy: boolean;
}

export function admissionChance(student: Student, college: College, legacy = false): { chance: number; trend: RateTrend; strength: Strength } {
  const trend = rateTrend(college);
  const s = strength(student, college);
  let x = logit(trend.expected);
  if (s.overall !== null) {
    // Falling short costs little at nearly open colleges, and a lot where
    // admitted students are strong, even if the admission rate looks friendly.
    const penalty = interpolate([[1000, 0.45], [1150, 0.8], [1300, 1.25]], s.satMid);
    x += 0.4 + (s.overall > 0 ? 0.95 : penalty) * s.overall;
  }
  const majors = student.majors.map(findMajor);
  if (majors.length > 0 && majors.every((m) => m?.competitive) && college.rate < 0.65) x -= 0.7;
  if (legacy && !college.public) x += 0.3;
  let chance = fromLogit(x);
  // Nobody is a sure thing where most qualified applicants are turned away.
  if (trend.expected < 0.2) chance = Math.min(chance, trend.expected * 2, 0.34);
  // And a college that turns most people away is never a safety.
  else if (trend.expected < 0.4) chance = Math.min(chance, 0.7);
  return { chance: clamp(chance, 0.01, 0.95), trend, strength: s };
}

function score(student: Student, college: College, named: boolean, legacy: boolean): Scored {
  const { chance, trend, strength: s } = admissionChance(student, college, legacy);
  const percent = Math.round(chance * 100);
  const category = tierOf(percent);

  const shares = student.majors.map((m) => findMajor(m)).filter((m) => m !== undefined).map((m) => college.programs[m.program] ?? 0);
  const best = shares.length ? Math.max(...shares) : null;
  const majorFit = best === null ? 0.5 : best === 0 ? 0 : 0.55 + Math.min(0.45, best * 3);

  // Where a college is matters more than its size or setting.
  const wants: [met: boolean, weight: number][] = [];
  if (student.regions.length || student.states?.length) {
    wants.push([Boolean(student.states?.includes(college.state)) || student.regions.some((r) => REGION[r]?.includes(college.state)), 3]);
  }
  if (CLIMATE[student.weather]) wants.push([CLIMATE[student.weather].includes(college.state), 1]);
  if (student.sizes.length) wants.push([student.sizes.includes(sizeOf(college)), 1]);
  if (student.settings.length) wants.push([student.settings.includes(settingOf(college) ?? ""), 1]);
  const total = wants.reduce((sum, [, weight]) => sum + weight, 0);
  const preferenceFit = total ? wants.reduce((sum, [met, weight]) => sum + (met ? weight : 0), 0) / total : 0.5;

  const outcome = college.gradRate ?? 0.4;
  const price = college.netPrice === null ? 0.4 : clamp(1 - (college.netPrice - 8000) / 32000, 0, 1);
  const fit = majorFit * 3 + preferenceFit * 5 + outcome * 3 + (student.costMatters ? price * 2 : 0)
    // Better-known, larger colleges break near-ties.
    + Math.min(1, Math.log10(college.size) / 5);
  return { college, chance, category, fit, named, trend, strength: s, legacy };
}

const PER_TIER = 5;
const MAX_PER_TIER = 8;
const TIERS: Category[] = ["reach", "target", "safety"];

// A reach should be a stretch, not a near-certain no. Each fallback is a
// little looser, so the tier is never empty.
function realisticReaches(pool: Scored[]): Scored[] {
  const close = pool.filter((s) => s.named || s.strength.overall === null || s.strength.overall > -1.2);
  if (close.length >= MAX_PER_TIER) return close;
  const possible = pool.filter((s) => s.named || s.chance >= 0.15);
  return possible.length >= MAX_PER_TIER ? possible : pool;
}

function pick(pool: Scored[], spreadStates: boolean, count: number): Scored[] {
  const ranked = [...pool].sort((a, b) => Number(b.named) - Number(a.named) || b.fit - a.fit || a.college.name.localeCompare(b.college.name));
  const chosen: Scored[] = [];
  const perState = new Map<string, number>();
  for (const s of ranked) {
    if (chosen.length >= count && !s.named) break;
    const used = perState.get(s.college.state) ?? 0;
    if (!s.named && spreadStates && used >= 2) continue;
    perState.set(s.college.state, used + 1);
    chosen.push(s);
  }
  for (const s of ranked) {
    if (chosen.length >= count) break;
    if (!chosen.includes(s)) chosen.push(s);
  }
  return chosen;
}

// Left out unless the student names them: service academies need a
// nomination, online campuses are a different choice, and we never ask about gender.
const SPECIAL = /^United States .*Academy$|Military|Maritime|Online|World Campus|Global Campus/;

export function matchColleges(student: Student, colleges: College[], changes: ListChanges = {}): CollegeMatch[] {
  const avoid = new Set([...findNamed((changes.avoidColleges ?? []).join(";"), colleges).map((c) => c.name), ...(changes.avoidColleges ?? [])]);
  const legacySet = new Set(findNamed(student.legacy, colleges));
  const named = new Set([...findNamed(student.considering, colleges), ...legacySet]);
  const artist = student.majors.some((m) => findMajor(m)?.program === "arts");
  const scored = colleges
    .filter((c) => {
      if (avoid.has(c.name)) return false;
      if (named.has(c)) return true;
      if (changes.avoidStates?.includes(c.state)) return false;
      if (changes.states?.length && !changes.states.includes(c.state)) return false;
      if (c.womenOnly || c.menOnly || SPECIAL.test(c.name)) return false;
      // Single-subject schools only suit someone who wants that subject.
      return Object.keys(c.programs).length >= 6 || (artist && (c.programs.arts ?? 0) > 0.5);
    })
    .map((c) => score(student, c, named.has(c), legacySet.has(c)));
  return TIERS.flatMap((tier) =>
    pick(tier === "reach" ? realisticReaches(scored.filter((s) => s.category === tier)) : scored.filter((s) => s.category === tier), student.regions.length === 0 && !student.states?.length && !changes.states?.length, clamp(changes.counts?.[tier] ?? PER_TIER, 1, MAX_PER_TIER))
      .sort((a, b) => a.chance - b.chance || a.college.name.localeCompare(b.college.name))
      .map((s) => describe(s, student))
  );
}

/** Rates a given set of colleges, in any order, with the same formula as the list. */
export function rateColleges(student: Student, colleges: College[]): CollegeMatch[] {
  const legacy = new Set(findNamed(student.legacy, colleges));
  const named = new Set([...findNamed(student.considering, colleges), ...legacy]);
  return colleges.map((c) => describe(score(student, c, named.has(c), legacy.has(c)), student));
}

function compare(value: number | null, above: string, near: string, below: string, missing: string): string {
  if (value === null) return missing;
  return value > 0.35 ? above : value >= -0.5 ? near : below;
}

function describe(s: Scored, student: Student): CollegeMatch {
  const { college: c, trend } = s;
  const majors = student.majors.filter((m) => findMajor(m));
  const offered = majors.filter((m) => (c.programs[findMajor(m)!.program] ?? 0) > 0);
  const setting = settingOf(c);

  const reasons: string[] = [];
  if (offered.length) reasons.push(`it awards degrees in the ${offered[0]} area`);
  if (CLIMATE[student.weather]?.includes(c.state)) reasons.push(`it has the ${CLIMATE_LABEL[student.weather]} you wanted`);
  if (student.sizes.includes(sizeOf(c))) reasons.push(`it's the ${sizeOf(c).toLowerCase()} size you asked for`);
  if (setting && student.settings.includes(setting)) reasons.push(`it's ${setting.toLowerCase()}, like you wanted`);
  if (student.costMatters && c.netPrice !== null && c.netPrice < 20000) reasons.push(`families pay about $${(Math.round(c.netPrice / 500) * 500).toLocaleString("en-US")} a year after aid`);
  if (c.gradRate !== null && c.gradRate >= 0.75) reasons.push(`${Math.round(c.gradRate * 100)}% of students graduate`);

  const trendText = trend.direction === "steady"
    ? `It admitted ${pct(c.rate)} of applicants, and that has held fairly steady.`
    : `It has been getting ${trend.direction} to get into: ${pct(trend.first)} of applicants were admitted in ${trend.firstYear}, and ${pct(trend.last)} most recently.`;
  const standing = compare(s.strength.overall,
    "Your numbers look stronger than most admitted students'.",
    "Your numbers look like those of typical admitted students.",
    "Your numbers are below those of most admitted students.",
    "Add a GPA or test score for odds based on you, not just the college.");
  const why = reasons.length ? ` Why it's here: ${reasons.slice(0, 3).join(", ")}.` : s.named ? " You mentioned this one." : "";

  const hasGpa = student.gpa !== null, hasTest = student.sat !== null || student.act !== null;
  const confidence = !hasGpa && !hasTest ? "low" : hasGpa && hasTest && c.sat25 !== null && student.majors.length > 0 ? "high" : "moderate";
  const overall = s.strength.overall;
  return {
    name: c.name, place: `${c.city}, ${c.state}`, category: s.category, percentage: Math.round(s.chance * 100),
    why_text: `${standing} ${trendText}${why}`,
    factors: {
      gpa_comparison: compare(s.strength.gpa,
        `Your ${student.gpa} is above our estimate of a typical admitted GPA here, about ${s.strength.typicalGpa.toFixed(1)}.`,
        `Your ${student.gpa} is close to our estimate of a typical admitted GPA here, about ${s.strength.typicalGpa.toFixed(1)}.`,
        `Your ${student.gpa} is below our estimate of a typical admitted GPA here, about ${s.strength.typicalGpa.toFixed(1)}.`,
        "No GPA added yet."),
      course_rigor: student.apCount === null ? "No AP or IB count added yet."
        : `You listed ${student.apCount} AP or IB ${student.apCount === 1 ? "class" : "classes"}. We'd expect around ${s.strength.typicalAps} for a college this selective.`,
      ec_strength: student.activities.length
        ? `You listed ${student.activities.length} ${student.activities.length === 1 ? "activity" : "activities"}. They aren't counted in the odds, because colleges judge them by reading your application.`
        : "No activities added yet. They aren't counted in the odds.",
      major_fit: majors.length === 0 ? "No major picked yet."
        : offered.length ? `This college awards degrees in the ${offered.join(", ")} ${offered.length === 1 ? "area" : "areas"}.`
        : `Few or no recent graduates here studied ${majors.join(" or ")}. Check that it's offered.`,
      social_fit: `${c.size.toLocaleString("en-US")} undergraduates${setting ? `, ${setting.toLowerCase()} setting` : ""}, in ${c.city}, ${c.state}.`,
    },
    confidence,
    merit_aid_likelihood: c.rate < 0.12 || overall === null ? "low" : overall > 0.8 ? "high" : overall > 0.1 ? "moderate" : "low",
  };
}
