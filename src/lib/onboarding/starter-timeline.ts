import { type Draft, gradYear, toNumber } from "./draft";

// The personalized timeline a freshman or sophomore gets at the end of
// onboarding. Built from their answers and the school calendar, no AI.

export interface TimelineEntry {
  title: string;
  due_date: string;
  why_text: string;
  what_to_do: string[];
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);
const clip = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`);

function goalSteps(goal: string): string[] {
  const g = goal.toLowerCase();
  if (/\b(app|website|game|code|coding|program)\b/.test(g)) return ["Write one sentence on who it's for and what it does", "Sketch the three main screens on paper", "Build the smallest version that works, then show two people"];
  if (/competition|olympiad|contest|tournament/.test(g)) return ["Find the next one and write down its sign-up date", "Try one past problem set or round", "Ask a teacher or teammate to practice with you weekly"];
  if (/intern|shadow|\bjob\b|work at/.test(g)) return ["List five local places you'd like to work", "Ask an adult you know for one introduction", "Send a short email asking to visit or help for a day"];
  if (/club|start|found/.test(g)) return ["Ask three friends if they'd join", "Find a teacher to sponsor it", "Plan the first meeting"];
  return ["Write down what finished would look like", "Pick one step you can do in an hour", "Tell someone who will ask you how it went"];
}

/** Splits a timeline into school years, which start in July. Grades run 9 to 12. */
export function groupByGrade(items: TimelineEntry[], currentGrade: string, now: Date = new Date()): { grade: number; items: TimelineEntry[] }[] {
  const grad = gradYear(currentGrade, now);
  const years = new Map<number, TimelineEntry[]>();
  for (const item of items) {
    const [year, month] = item.due_date.split("-").map(Number);
    const grade = Math.min(12, Math.max(9, 12 - (grad - (year + (month >= 7 ? 1 : 0)))));
    years.set(grade, [...(years.get(grade) ?? []), item]);
  }
  return [...years].map(([grade, list]) => ({ grade, items: list }));
}

export function buildStarterTimeline(draft: Draft, now: Date = new Date()): TimelineEntry[] {
  const grad = gradYear(draft.grade, now);
  // A date in the school year the student is a given grade in (9 to 12).
  const during = (grade: number, month: number, day: number) => new Date(grad - 12 + grade - (month >= 7 ? 1 : 0), month - 1, day);
  const inDays = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const gpa = toNumber(draft.unweightedGpa);
  const aps = toNumber(draft.apCount);
  const likes = [...draft.interests, ...draft.hobbies, ...draft.sports, ...draft.activities];
  const major = draft.majors[0];
  const entries: { date: Date; entry: Omit<TimelineEntry, "due_date"> }[] = [];
  const add = (date: Date, title: string, why_text: string, what_to_do: string[]) => entries.push({ date, entry: { title: clip(title, 120), why_text, what_to_do } });
  // The next time a yearly date comes around.
  const next = (month: number, day: number) => {
    const d = new Date(now.getFullYear(), month - 1, day);
    return d > now ? d : new Date(now.getFullYear() + 1, month - 1, day);
  };

  if (draft.goal.trim()) {
    add(inDays(21), `Take the first step: ${clip(draft.goal.trim(), 90)}`, "You told us you want to do this. Starting small now leaves room to grow it over the next few years.", goalSteps(draft.goal));
  } else {
    add(inDays(21), "Pick one thing you'd like to do in high school", "One project you care about tells colleges more than a long list of clubs.", ["Write down three ideas, even silly ones", "Circle the one you'd do for free", "Spend an hour on it this week"]);
  }

  if (likes.length >= 2) {
    add(inDays(45), `Try something that links ${list(likes.slice(0, 2))}`, "The overlap between your interests is where you'll stand out, because few other people share it.", ["Search for a club, class or video that mixes the two", "Try it once", "Write down what you liked and what you didn't"]);
  } else {
    add(inDays(45), "Try one new club or activity", "Early high school is the easiest time to experiment.", ["Look at your school's club list", "Go to one meeting", "Keep it if you'd go again without being asked"]);
  }

  if (major) {
    add(inDays(75), `Find out what ${major} is really like`, "It's easier to change your mind now than in college.", [`Talk to one person who studies or works in ${major}`, "Ask what an ordinary day looks like", "Watch one intro college lecture online"]);
  } else {
    add(inDays(75), "Explore two possible majors", "You don't need to choose yet. Knowing what's out there helps you notice what you like.", ["Use Career Path in Kairos to see where majors lead", "Pick two that sound interesting", "Talk to one person in either"]);
  }

  add(next(2, 15), "Choose next year's classes", "Colleges look at whether you took harder classes as you went, especially in subjects you like.",
    [
      aps === null || aps === 0 ? "Ask which honors or AP classes you could start with" : "Add one more challenging class if this year feels manageable",
      major ? `Look for a class that connects to ${major}` : "Include one class you're simply curious about",
      "Check the plan with your counselor",
    ]);

  add(next(4, 1), "Plan your summer", "Many summer programs close in spring, and a job or project counts just as much.",
    ["Decide between a job, a program, or your own project", "Write down any application dates", draft.goal.trim() ? "Set aside time for the goal you told us about" : "Leave time to rest too"]);

  add(next(6, 1), gpa !== null && gpa < 3.3 ? "Bring up one grade" : "Check in on your grades",
    gpa !== null && gpa < 3.3 ? "Colleges notice an upward trend, and you have time to build one." : "Your transcript is the biggest part of an application, and it starts counting now.",
    ["Pick the class with the most room to improve", "Visit the teacher once with specific questions", "Update your GPA in Kairos"]);

  add(during(10, 10, 10), "Take the PSAT for practice", "It's low stakes, and it shows what to work on before the one that counts.", ["Ask your counselor how to sign up", "Try one free practice section first", "Save your score report"]);
  add(during(11, 9, 15), "Go deeper in one activity", "By junior year, commitment to one or two things matters more than variety.", ["Choose the activity you'd miss most", "Offer to run one event or project", "Keep notes on what you did"]);
  add(during(11, 10, 10), "Take the PSAT that counts", "Junior year scores can qualify you for National Merit.", ["Review last year's score report", "Do two timed practice sections", "Get your score report and plan for the SAT or ACT"]);
  add(during(11, 2, 1), "Build your college list", "Your grades and interests will be clear enough by then for real odds.", ["Update your profile in Kairos", "Generate your reach, target and safety list", "Plan one or two visits"]);
  add(during(11, 3, 10), "Take the SAT or ACT", "Testing in spring leaves time to try again before applications.", ["Take a free practice test of each", "Pick the one that suits you", "Sign up at least five weeks ahead"]);
  add(during(11, 5, 1), "Ask two teachers for recommendations", "Teachers write better letters with the summer to think.", ["Choose teachers who have seen you work hard", "Ask in person", "Share a short list of what you're proud of"]);
  add(during(12, 8, 1), "Start your applications", "The Common App opens on August 1, and most early deadlines are in November.", ["Create your Common App account", "Draft your main essay in Kairos", "Write down every deadline"]);

  // The first three have flexible dates. Move them off anything nearby, so the
  // plan never opens with two things due in the same week.
  const DAY = 24 * 60 * 60 * 1000;
  for (const flexible of entries.slice(0, 3)) {
    while (entries.some((e) => e !== flexible && Math.abs(e.date.getTime() - flexible.date.getTime()) < 8 * DAY)) {
      flexible.date = new Date(flexible.date.getFullYear(), flexible.date.getMonth(), flexible.date.getDate() + 1);
    }
  }

  return entries
    .filter((e) => e.date > now)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map((e) => ({ ...e.entry, due_date: iso(e.date) }));
}
