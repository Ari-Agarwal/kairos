import { type Draft, EMPTY_DRAFT, gradYear } from "../../src/lib/onboarding/draft";

export interface TestStudent {
  label: string;
  mode: "form" | "chat";
  draft: Draft;
}

const NOW = new Date();

function student(label: string, mode: "form" | "chat", grade: string, answers: Partial<Draft>): TestStudent {
  const defaults = grade === "Freshman" || grade === "Sophomore" ? { knowsMajor: "yes" } : { comfort: "none" };
  const age = { Freshman: "14", Sophomore: "15", Junior: "16", Senior: "17" }[grade] ?? "16";
  return { label, mode, draft: { ...EMPTY_DRAFT, fullName: "Test Student", age, grade, classOf: String(gradYear(grade, NOW)), ...defaults, ...answers } };
}

// Twenty students chosen to stress different parts of onboarding. The junior
// and senior answers can also be typed into other college tools to compare.
export const STUDENTS: TestStudent[] = [
  student("freshman, no idea, STEM", "form", "Freshman", { knowsMajor: "no", field: "stem", majors: ["Biology"], interests: ["Science", "Animals"], unweightedGpa: "3.6", goal: "Intern at a vet clinic" }),
  student("freshman, no idea, humanities, skips majors", "chat", "Freshman", { knowsMajor: "no", field: "humanities" }),
  student("freshman, skips everything optional", "form", "Freshman", {}),
  student("sophomore, app builder", "form", "Sophomore", { majors: ["Computer Science"], interests: ["Coding", "Helping people"], goal: "Make an app", apCount: "1", unweightedGpa: "3.9" }),
  student("sophomore, low GPA, athlete", "chat", "Sophomore", { majors: ["Business"], sports: ["Soccer"], unweightedGpa: "2.1", goal: "Start a sneaker club" }),
  student("sophomore, own major and own hobby", "form", "Sophomore", { majors: ["Marine Archaeology"], hobbies: ["Kite building"], schoolNote: "I switched schools last year." }),
  student("sophomore, accents and very long goal", "form", "Sophomore", { fullName: "Zoë Nguyễn-O'Brien", majors: ["History"], goal: "Write a novel ".repeat(35).trim() }),
  student("junior, skips everything optional", "form", "Junior", {}),
  student("junior, top stats, CS", "form", "Junior", { comfort: "sure", considering: "MIT, Stanford, Georgia Tech", unweightedGpa: "4.0", weightedGpa: "4.8", apCount: "12", majors: ["Computer Science"], sat: "1570" }),
  student("junior, solid all-rounder", "chat", "Junior", { comfort: "some", unweightedGpa: "3.6", weightedGpa: "4.0", apCount: "4", majors: ["Biology"], sat: "1280", weather: "warm", sizes: ["Large"] }),
  student("junior, low GPA, cost matters", "form", "Junior", { unweightedGpa: "2.3", apCount: "0", majors: ["Education"], regions: ["Midwest"], costMatters: "yes" }),
  student("junior, great scores and weak grades", "form", "Junior", { unweightedGpa: "2.8", sat: "1500", majors: ["Physics"] }),
  student("junior, great grades and weak scores", "chat", "Junior", { unweightedGpa: "3.98", act: "21", majors: ["English"], apCount: "7" }),
  student("junior, very narrow preferences", "form", "Junior", { unweightedGpa: "3.5", majors: ["Philosophy"], weather: "snowy", regions: ["West"], sizes: ["Small"], settings: ["Rural"] }),
  student("junior, wants everything", "form", "Junior", { unweightedGpa: "3.5", majors: ["Nursing", "History", "Mathematics"], regions: ["Northeast", "South", "Midwest", "West"], sizes: ["Small", "Medium", "Large"], settings: ["Urban", "Suburban", "Rural"] }),
  student("senior, legacy", "form", "Senior", { comfort: "some", legacy: "Boston College (mom)", unweightedGpa: "3.85", act: "32", majors: ["Economics"] }),
  student("senior, long list with typos and unknowns", "form", "Senior", { comfort: "sure", considering: "umich, Perdue, NYU; Hogwarts, ucla\nOhio State, Spelman College, West Point", unweightedGpa: "3.7", sat: "1350", majors: ["Political Science"] }),
  student("senior, arts", "chat", "Senior", { majors: ["Visual/Performing Arts"], interests: ["Art", "Music"], unweightedGpa: "3.4", settings: ["Urban"] }),
  student("senior, lowest possible numbers", "form", "Senior", { unweightedGpa: "0.1", weightedGpa: "0.1", apCount: "0", sat: "400", act: "1" }),
  student("senior, highest possible numbers", "form", "Senior", { unweightedGpa: "4", weightedGpa: "6", apCount: "25", sat: "1600", act: "36", majors: ["Mathematics"] }),
];
