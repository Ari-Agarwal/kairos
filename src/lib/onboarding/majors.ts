// The majors offered during onboarding, grouped the way the wireframes group
// them, with the Scorecard program area each one maps to. `competitive` marks
// programs that many colleges admit to separately, at lower rates.
export type Field = "stem" | "humanities";

export interface Major {
  name: string;
  field: Field;
  program: string;
  common?: boolean;
  competitive?: boolean;
}

export const MAJOR_LIST: Major[] = [
  { name: "Biology", field: "stem", program: "bio", common: true },
  { name: "Chemistry", field: "stem", program: "phys" },
  { name: "Computer Science", field: "stem", program: "cs", common: true, competitive: true },
  { name: "Engineering (general)", field: "stem", program: "eng", common: true, competitive: true },
  { name: "Environmental Science", field: "stem", program: "env", common: true },
  { name: "Mathematics", field: "stem", program: "math", common: true },
  { name: "Medicine / Pre-Med", field: "stem", program: "bio", common: true },
  { name: "Nursing", field: "stem", program: "health", common: true, competitive: true },
  { name: "Physics", field: "stem", program: "phys", common: true },
  { name: "Psychology", field: "stem", program: "psych", common: true },
  { name: "Public Health", field: "stem", program: "health" },
  { name: "Business", field: "humanities", program: "bus", common: true },
  { name: "Economics", field: "humanities", program: "soc", common: true },
  { name: "Education", field: "humanities", program: "edu", common: true },
  { name: "English", field: "humanities", program: "engl", common: true },
  { name: "Finance", field: "humanities", program: "bus" },
  { name: "History", field: "humanities", program: "hist", common: true },
  { name: "International Relations", field: "humanities", program: "soc" },
  { name: "Journalism", field: "humanities", program: "comm", common: true },
  { name: "Philosophy", field: "humanities", program: "phil", common: true },
  { name: "Political Science", field: "humanities", program: "soc", common: true },
  { name: "Sociology", field: "humanities", program: "soc" },
  { name: "Visual/Performing Arts", field: "humanities", program: "arts", common: true },
];

const BY_NAME = new Map(MAJOR_LIST.map((m) => [m.name.toLowerCase(), m]));

export function findMajor(name: string): Major | undefined {
  return BY_NAME.get(name.trim().toLowerCase());
}

// Which majors an interest, hobby or activity tends to lead into.
const LEADS_TO: Record<string, string[]> = {
  Animals: ["Biology", "Environmental Science"], Art: ["Visual/Performing Arts"], "Building things": ["Engineering (general)", "Physics"],
  Business: ["Business", "Economics"], Coding: ["Computer Science", "Mathematics"], Environment: ["Environmental Science", "Biology"],
  Film: ["Visual/Performing Arts", "Journalism"], Food: ["Chemistry", "Public Health"], Gaming: ["Computer Science", "Psychology"],
  "Helping people": ["Nursing", "Psychology", "Education"], History: ["History", "Political Science"], "Law and debate": ["Political Science", "Philosophy"],
  Math: ["Mathematics", "Economics"], Music: ["Visual/Performing Arts"], Politics: ["Political Science", "International Relations"],
  Science: ["Biology", "Chemistry", "Physics"], Space: ["Physics", "Engineering (general)"], Writing: ["English", "Journalism"],
  Chess: ["Mathematics"], Drawing: ["Visual/Performing Arts"], Hiking: ["Environmental Science"], Photography: ["Visual/Performing Arts", "Journalism"],
  "Playing an instrument": ["Visual/Performing Arts"], Reading: ["English", "History"], "Video editing": ["Visual/Performing Arts", "Journalism"],
  "Band or orchestra": ["Visual/Performing Arts"], Debate: ["Political Science", "Philosophy"], "Model UN": ["International Relations", "Political Science"],
  Research: ["Biology", "Chemistry"], Robotics: ["Engineering (general)", "Computer Science"], "Student government": ["Political Science"],
  Theater: ["Visual/Performing Arts"], Tutoring: ["Education"], Volunteering: ["Public Health", "Sociology"], "Yearbook or newspaper": ["Journalism", "English"],
};

/** Up to four majors, most often pointed to first. */
export function suggestMajors(likes: string[]): string[] {
  const votes = new Map<string, number>();
  for (const like of likes) (LEADS_TO[like] ?? []).forEach((m, i) => votes.set(m, (votes.get(m) ?? 0) + 1 - i * 0.1));
  return [...votes].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 4).map(([m]) => m);
}
