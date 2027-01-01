import { describe, expect, it } from "vitest";
import { STUDENTS } from "../../../tests/fixtures/students";
import { admissionChance, type College, findNamed, lookUpNames, matchColleges, rateColleges, rateTrend, type Student, studentFromDraft } from "./college-match";
import { type DraftKey, EMPTY_DRAFT, gradYear, isUnderclassman, parseDraft, toNumber } from "./draft";
import { applyAnswer, firstProblem, getChatItems, getSteps, isTooYoung } from "./flow";
import { collegesThatFit, personalSteps, TOTAL_COLLEGES } from "./live";
import { MAJOR_LIST, suggestMajors } from "./majors";
import { reactTo } from "./reactions";
import { applyChanges } from "./list-feedback";
import { buildResult, COLLEGES, profileFields } from "./result";
import { buildStarterTimeline, groupByGrade } from "./starter-timeline";
import { parseSession } from "./storage";
import { studentFromProfile } from "./student-profile";

const NOW = new Date();
const student = (changes: Partial<Student> = {}): Student => ({ ...studentFromDraft(EMPTY_DRAFT), gpa: 3.6, sat: 1280, majors: ["Biology"], ...changes });
const college = (name: string): College => COLLEGES.find((c) => c.name === name)!;
const names = (s: Student, changes = {}) => matchColleges(s, COLLEGES, changes).map((m) => m.name);

describe("20 test students", () => {
  it.each(STUDENTS)("$label", ({ draft }) => {
    expect(firstProblem(draft, NOW)).toBeNull();
    const result = buildResult(draft, NOW);
    expect(buildResult(draft, NOW)).toEqual(result);

    if (result.kind === "timeline") {
      expect(isUnderclassman(draft)).toBe(true);
      expect(result.items.length).toBeGreaterThanOrEqual(8);
      const dates = result.items.map((i) => i.due_date);
      expect(dates).toEqual([...dates].sort());
      for (const item of result.items) expect(new Date(`${item.due_date}T23:59:59`).getTime()).toBeGreaterThan(NOW.getTime());
    } else {
      const ids = result.matches.map((m) => m.name);
      expect(new Set(ids).size).toBe(ids.length);
      expect(result.matches.length).toBeGreaterThanOrEqual(10);
      for (const m of result.matches) {
        expect(m.percentage).toBeGreaterThanOrEqual(1);
        expect(m.percentage).toBeLessThanOrEqual(95);
        if (m.category === "reach") expect(m.percentage).toBeLessThan(35);
        if (m.category === "target") {
          expect(m.percentage).toBeGreaterThanOrEqual(35);
          expect(m.percentage).toBeLessThanOrEqual(70);
        }
        if (m.category === "safety") expect(m.percentage).toBeGreaterThan(70);
      }
    }
    const row = profileFields(draft);
    for (const required of [row.grade_level, row.unweighted_gpa, row.weighted_gpa, row.intended_major, row.current_school]) expect(required).not.toBeNull();
    expect(JSON.stringify(row)).not.toMatch(/undefined|NaN/);
    expect(row).not.toHaveProperty("age");
  });
});

describe("match engine", () => {
  it("never lowers the odds when grades or scores go up", () => {
    for (const c of COLLEGES) {
      const chance = (s: Partial<Student>) => admissionChance(student(s), c).chance;
      expect(chance({ gpa: 3.9 })).toBeGreaterThanOrEqual(chance({ gpa: 3.2 }));
      expect(chance({ sat: 1450 })).toBeGreaterThanOrEqual(chance({ sat: 1150 }));
    }
  });
  it("keeps the most selective colleges a reach for everyone", () => {
    const best = student({ gpa: 4, sat: 1600, act: 36, apCount: 25 });
    for (const c of COLLEGES.filter((c) => c.rate < 0.15)) expect(admissionChance(best, c, true).chance).toBeLessThan(0.35);
  });
  it("uses several years, so one odd year moves the estimate less than itself", () => {
    const base = { ...college("Clemson University"), history: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5] };
    const spike = { ...base, history: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.3] };
    expect(rateTrend(base).expected).toBeCloseTo(0.5);
    expect(rateTrend(spike).expected).toBeGreaterThan(0.3);
    expect(rateTrend(spike).direction).toBe("harder");
  });
  it("gives every college its own name, so saved stats never mix up two schools", () => {
    expect(new Set(COLLEGES.map((c) => c.name.toLowerCase())).size).toBe(COLLEGES.length);
  });
  it("finds colleges by nickname, short name and family wording", () => {
    const found = (text: string) => findNamed(text, COLLEGES).map((c) => c.name);
    expect(found("umich, Purdue, NYU")).toEqual(["University of Michigan", "Purdue University", "New York University"]);
    expect(found("legacy at Duke (parent alum), or none")).toEqual(["Duke University"]);
    expect(found("Texas A&M University; U.C.L.A.")).toEqual(["Texas A&M University", "University of California, Los Angeles"]);
    expect(found("Hogwarts, none, n/a, ,,")).toEqual([]);
    expect(lookUpNames("Perdue, umich, none, n/a, West Point", COLLEGES).missing).toEqual(["Perdue"]);
  });
  it("lists every named college, and leaves special ones out unless named", () => {
    expect(names(student({ considering: "Harvard University, Spelman College" }))).toEqual(expect.arrayContaining(["Harvard University", "Spelman College"]));
    for (const s of [student(), student({ gpa: 4, sat: 1600 })]) expect(names(s).join()).not.toMatch(/Military|Naval Academy|Spelman|Wellesley/);
  });
  it("is honest with weak numbers at colleges with strong students", () => {
    for (const name of ["University of Minnesota-Twin Cities", "Ohio State University", "Indiana University-Bloomington"]) {
      expect(admissionChance(student({ gpa: 2.3, sat: null }), college(name)).chance, name).toBeLessThan(0.25);
    }
    expect(admissionChance(student({ gpa: 2.3, sat: null }), college("Youngstown State University")).chance).toBeGreaterThan(0.5);
  });
  it("respects a chosen region, even for a low GPA", () => {
    for (const gpa of [2.3, 3.2, 3.9]) {
      const list = matchColleges(student({ gpa, sat: null, regions: ["Midwest"] }), COLLEGES);
      const inside = list.filter((m) => /, (IA|IL|IN|KS|MI|MN|MO|ND|NE|OH|SD|WI)$/.test(m.place));
      expect(inside.length / list.length).toBeGreaterThanOrEqual(0.8);
    }
  });
  it("marks odds low confidence without grades or scores", () => {
    expect(matchColleges(student({ gpa: null, sat: null }), COLLEGES).every((m) => m.confidence === "low")).toBe(true);
  });
  it("applies typed requests and ignores malformed ones", () => {
    const asked = applyChanges(student(), { states: ["oh", "MI"], avoid_colleges: ["Ohio State University"], reach_count: 3, safety_count: 99 });
    const list = matchColleges(asked.student, COLLEGES, asked.changes);
    expect(asked.changed).toBe(true);
    expect(list.every((m) => /, (OH|MI)$/.test(m.place))).toBe(true);
    expect(list.map((m) => m.name)).not.toContain("Ohio State University");
    expect(list.filter((m) => m.category === "reach").length).toBeLessThanOrEqual(3);
    expect(list.filter((m) => m.category === "safety").length).toBeLessThanOrEqual(8);
    for (const junk of [null, "x", 5, {}, { states: "CA", sizes: [1], weather: "hot", reach_count: "9" }]) {
      const ignored = applyChanges(student(), junk);
      expect(ignored.changed).toBe(false);
      expect(names(ignored.student, ignored.changes)).toEqual(names(student()));
    }
  });
});

describe("profile round trip", () => {
  it("gives the same list after saving as it did in onboarding", () => {
    for (const { draft } of STUDENTS.filter((s) => !isUnderclassman(s.draft))) {
      const row = { ...profileFields(draft), budget_ceiling: null };
      expect(names(studentFromProfile(row))).toEqual(names(studentFromDraft(draft)));
    }
  });
  it("reads places from free text", () => {
    const from = (geographic_pref: string) => studentFromProfile({ ...profileFields(EMPTY_DRAFT), budget_ceiling: null, geographic_pref });
    expect(from("West Virginia")).toMatchObject({ regions: [], states: ["WV"] });
    expect(from("South Carolina or the West Coast")).toMatchObject({ regions: [], states: ["SC", "CA", "OR", "WA"] });
  });
});

describe("flow", () => {
  it("routes by grade and by what they know", () => {
    const ids = (d: object) => getSteps({ ...EMPTY_DRAFT, ...d }, NOW).map((s) => s.id);
    expect(ids({})).toEqual(["about"]);
    expect(ids({ grade: "Freshman", knowsMajor: "no", field: "stem" })).toEqual(["about", "welcome", "interests", "sense", "broad", "common", "school", "goal"]);
    expect(ids({ grade: "Sophomore", knowsMajor: "yes" })).toEqual(["about", "welcome", "interests", "sense", "majors", "school", "goal"]);
    expect(ids({ grade: "Junior" })).toEqual(["about", "welcome", "comfort", "interests", "legacy", "preferences", "school"]);
  });
  it("asks the same questions in chat as in the form", () => {
    for (const { draft } of STUDENTS) {
      const steps = getSteps(draft, NOW);
      expect(getChatItems(steps).map((i) => i.question)).toEqual(steps.flatMap((s) => s.questions));
    }
  });
  it("clears answers that no longer apply", () => {
    const d = { ...EMPTY_DRAFT, knowsMajor: "no", field: "stem", majors: ["Biology"] };
    expect(applyAnswer(d, "field", "humanities").majors).toEqual([]);
    expect(applyAnswer(d, "knowsMajor", "yes")).toMatchObject({ field: "", majors: [] });
    expect(applyAnswer(d, "field", "stem").majors).toEqual(["Biology"]);
  });
  it("stops anyone under 14 and nobody older", () => {
    expect(isTooYoung({ ...EMPTY_DRAFT, age: "13" })).toBe(true);
    expect(isTooYoung({ ...EMPTY_DRAFT, age: "14" })).toBe(false);
    expect(firstProblem({ ...STUDENTS[0].draft, age: "13" })).not.toBeNull();
  });
  it("rejects impossible numbers and accepts edge ones", () => {
    const bad = (d: object) => firstProblem({ ...STUDENTS[7].draft, ...d }, NOW);
    for (const d of [{ unweightedGpa: "5" }, { unweightedGpa: "abc" }, { unweightedGpa: "0" }, { sat: "1601" }, { sat: "1200.5" }, { act: "37" }, { apCount: "-1" }, { weightedGpa: "95" }]) expect(bad(d)).not.toBeNull();
    for (const d of [{ unweightedGpa: "4.0" }, { sat: "400" }, { act: "36" }, { apCount: "0" }]) expect(bad(d)).toBeNull();
    expect(toNumber(" 3.5 ")).toBe(3.5);
    expect(toNumber("1e3")).toBeNull();
  });
  it("rolls the graduation year over in July", () => {
    expect(gradYear("Senior", new Date(2027, 5, 30))).toBe(2027);
    expect(gradYear("Senior", new Date(2027, 6, 1))).toBe(2028);
    expect(gradYear("Freshman", new Date(2026, 11, 31))).toBe(2030);
  });
});

describe("starter timeline on any day of the year", () => {
  it("is sorted, in the future and long enough", () => {
    for (let day = 0; day < 365; day += 7) {
      const now = new Date(2027, 0, 1 + day);
      for (const grade of ["Freshman", "Sophomore"]) {
        const dates = buildStarterTimeline({ ...EMPTY_DRAFT, grade }, now).map((i) => new Date(`${i.due_date}T12:00:00`).getTime());
        expect(dates.length).toBeGreaterThanOrEqual(8);
        expect(dates).toEqual([...dates].sort((a, b) => a - b));
        expect(dates[0]).toBeGreaterThan(now.getTime());
        for (let i = 1; i < dates.length; i++) expect(dates[i] - dates[i - 1]).toBeGreaterThan(7 * 24 * 60 * 60 * 1000);
      }
    }
  });
});

describe("untrusted input", () => {
  it("survives damaged or hostile saved data", () => {
    for (const raw of [null, "", "{", "[]", "null", "5", '{"savedAt":"x"}', '{"savedAt":1}']) expect(parseSession(raw)).toBeNull();
    const s = parseSession(JSON.stringify({ savedAt: Date.now(), draft: { age: 5, majors: "x", hobbies: [1, " a ", "a"], evil: true }, mode: "nope", question: -2 }));
    expect(s).toMatchObject({ mode: null, question: 0, draft: { age: "", majors: [], hobbies: ["a"] } });
    expect(s?.draft).not.toHaveProperty("evil");
  });
  it("caps lengths", () => {
    const d = parseDraft({ goal: "x".repeat(9999), majors: Array.from({ length: 99 }, (_, i) => `${i}${"y".repeat(200)}`) });
    expect(d.goal.length).toBe(500);
    expect(d.majors.length).toBe(15);
    expect(d.majors[0].length).toBe(80);
  });
});

describe("every kind of junior and senior", () => {
  it("gets at least one college in every tier", () => {
    for (const gpa of [null, 1, 2, 2.5, 3, 3.5, 4]) {
      for (const sat of [null, 800, 1100, 1400, 1600]) {
        for (const extra of [{}, { regions: ["West"] }, { majors: ["Nursing"], regions: ["Northeast"] }]) {
          const tiers = new Set(matchColleges(student({ gpa, sat, ...extra }), COLLEGES).map((m) => m.category));
          expect([...tiers], JSON.stringify({ gpa, sat, extra })).toEqual(["reach", "target", "safety"]);
        }
      }
    }
  });
});

describe("live feedback", () => {
  it.each(STUDENTS)("the sliders start from the same odds as the list: $label", ({ draft }) => {
    const result = buildResult(draft, NOW);
    if (result.kind !== "list") return;
    const rerun = new Map(rateColleges(studentFromDraft(draft), result.colleges).map((m) => [m.name, m]));
    for (const m of result.matches) expect(rerun.get(m.name)).toEqual(m);
  });
  it("counts every college until something narrows it down", () => {
    expect(TOTAL_COLLEGES).toBe(COLLEGES.length);
    expect(collegesThatFit(EMPTY_DRAFT)).toBe(TOTAL_COLLEGES);
    const west = collegesThatFit({ ...EMPTY_DRAFT, regions: ["West"] });
    expect(west).toBeGreaterThan(0);
    expect(west).toBeLessThan(TOTAL_COLLEGES);
    expect(collegesThatFit({ ...EMPTY_DRAFT, regions: ["West"], sizes: ["Small"] })).toBeLessThan(west);
    const nursing = COLLEGES.filter((c) => (c.programs.health ?? 0) > 0).length;
    expect(collegesThatFit({ ...EMPTY_DRAFT, majors: ["Nursing"] })).toBe(nursing);
  });
  it("shows only the steps a student's own answers created", () => {
    const blank = { ...EMPTY_DRAFT, grade: "Freshman" };
    expect(personalSteps(blank, NOW)).toEqual([]);
    expect(personalSteps({ ...blank, goal: "Make an app" }, NOW).map((s) => s.title)).toEqual(["Take the first step: Make an app"]);
  });
  it("groups every step into a school year, in order", () => {
    for (const { draft } of STUDENTS.filter((s) => isUnderclassman(s.draft))) {
      const items = buildStarterTimeline(draft, NOW);
      const years = groupByGrade(items, draft.grade, NOW);
      expect(years.flatMap((y) => y.items)).toEqual(items);
      expect(years.map((y) => y.grade)).toEqual([...new Set(years.map((y) => y.grade))].sort((a, b) => a - b));
    }
  });
  it("suggests only majors that exist", () => {
    const known = new Set(MAJOR_LIST.map((m) => m.name));
    for (const step of STUDENTS.flatMap((s) => getSteps(s.draft, NOW))) for (const q of step.questions) {
      if (q.kind === "tags") for (const o of q.groups.flatMap((g) => g.options)) expect(suggestMajors([o]).every((m) => known.has(m))).toBe(true);
    }
    expect(suggestMajors(["Coding", "Gaming", "Robotics"])[0]).toBe("Computer Science");
  });
  it("always has something sensible for Kai to say", () => {
    for (const { draft } of STUDENTS) for (const key of Object.keys(draft) as DraftKey[]) {
      const line = reactTo(key, draft);
      if (draft[key].length === 0) expect(line).toBeNull();
      if (line) expect(line).not.toMatch(/undefined|NaN|null/);
    }
  });
});
