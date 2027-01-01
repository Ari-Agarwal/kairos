import { type Draft, type DraftKey, type ListKey, type TextKey, GRADES, gradYear, isUnderclassman, toNumber } from "./draft";
import { MAJOR_LIST, suggestMajors } from "./majors";

// One definition of every onboarding screen. The form shows a step's questions
// together; chat asks them one at a time. Both read from here, so the two modes
// can never drift apart.

export interface Option {
  value: string;
  label: string;
  hint?: string;
}

/** A slider next to a number box, so nobody has to type. */
export interface Dial {
  from: number;
  to: number;
  step: number;
  start: number;
}

interface QuestionBase {
  label: string;
  /** How Kai words it in chat. */
  ask: string;
  hint?: string;
  required?: string;
}

export type Question = QuestionBase &
  (
    | { kind: "text" | "longtext"; key: TextKey; placeholder?: string }
    | { kind: "number"; key: TextKey; placeholder?: string; min: number; max: number; decimals?: boolean; outOfRange: string; dial?: Dial }
    | { kind: "choice"; key: TextKey; options: Option[] }
    | { kind: "tags"; key: ListKey; groups: { label?: string; options: string[] }[]; addLabel?: string }
  );

export type Scene =
  | "hello" | "choose" | "about" | "timeline" | "belong" | "interests" | "think" | "fork"
  | "majors" | "school" | "goal" | "legacy" | "preferences" | "search" | "celebrate" | "early";

export interface Step {
  id: string;
  /** Short name for the progress bar. */
  name: string;
  title: string;
  blurb?: string;
  kai: string;
  scene: Scene;
  note?: string;
  welcome?: { heading: string; body: string; button: string };
  questions: Question[];
}

export const MIN_AGE = 14;

const choices = (values: readonly string[]): Option[] => values.map((v) => ({ value: v, label: v }));

const CHANGE_NOTE = "Remember, this can change as time goes on.";

const INTERESTS = ["Animals", "Art", "Building things", "Business", "Coding", "Environment", "Film", "Food", "Gaming", "Helping people", "History", "Law and debate", "Math", "Music", "Politics", "Science", "Space", "Writing"];
const HOBBIES = ["Baking", "Chess", "Drawing", "Hiking", "Photography", "Playing an instrument", "Reading", "Video editing"];
const SPORTS = ["Baseball/Softball", "Basketball", "Cross country", "Dance", "Football", "Golf", "Gymnastics", "Lacrosse", "Soccer", "Swimming", "Tennis", "Track and field", "Volleyball", "Wrestling"];
const ACTIVITIES = ["Band or orchestra", "Debate", "Job", "Model UN", "Research", "Robotics", "Student government", "Theater", "Tutoring", "Volunteering", "Yearbook or newspaper"];

function aboutStep(draft: Draft, now: Date): Step {
  const first = gradYear("Senior", now);
  const years = [0, 1, 2, 3].map((n) => String(first + n));
  return {
    id: "about", name: "You", scene: "about",
    title: "Tell us about yourself",
    kai: "Nice to meet you. Just the basics first.",
    questions: [
      { kind: "text", key: "fullName", label: "Name", ask: "First things first, what's your name?", placeholder: "Alex Rivera", required: "Add your name to continue." },
      {
        kind: "number", key: "age", label: "Age", ask: "How old are you?", placeholder: "16",
        min: 5, max: 99, outOfRange: "Enter your age as a number.", required: "Add your age to continue.",
        hint: "Only used to check you're old enough. We don't save it.",
      },
      { kind: "choice", key: "grade", label: "Grade", ask: "What grade are you in?", options: choices(GRADES), required: "Pick your grade to continue." },
      { kind: "choice", key: "classOf", label: "Class of", ask: "And which class are you graduating with?", options: choices(years), required: "Pick your graduation year to continue." },
    ],
  };
}

function interestStep(under: boolean): Step {
  return {
    id: "interests", name: "Interests", scene: "interests",
    title: "What are your interests?",
    blurb: under
      ? "Tap anything you'd happily do on a free Saturday. Then look for what your picks have in common."
      : "Tap what fits. I'll use it to suggest majors in a minute.",
    kai: under ? "Don't overthink it. The links between these are often where a major comes from." : "This is the fun part.",
    questions: [
      { kind: "tags", key: "interests", label: "Interests", ask: "What are you into? Tap as many as you like.", groups: [{ options: INTERESTS }], addLabel: "Add your own interest" },
      { kind: "tags", key: "hobbies", label: "Hobbies", ask: "Any hobbies?", groups: [{ options: HOBBIES }], addLabel: "Add a hobby" },
      { kind: "tags", key: "sports", label: "Sports", ask: "Do you play any sports?", groups: [{ options: SPORTS }], addLabel: "Add a sport" },
      { kind: "tags", key: "activities", label: "Extracurriculars", ask: "What about clubs, jobs or other activities?", groups: [{ options: ACTIVITIES }], addLabel: "Add an activity" },
      ...(under
        ? [{
            kind: "longtext" as const, key: "interestsNote" as const, label: "Anything linking them?",
            ask: "Look at what you picked. Is there anything that links them?",
            placeholder: "I like figuring out how things work, then showing other people",
          }]
        : []),
    ],
  };
}

function schoolStep(draft: Draft): Step {
  const under = isUnderclassman(draft);
  const gpa = (key: "unweightedGpa" | "weightedGpa", label: string, max: number, ask: string, placeholder: string): Question => ({
    kind: "number", key, label, ask, placeholder, min: 0.1, max, decimals: true, dial: { from: 1, to: max, step: 0.05, start: max === 4 ? 3.3 : 3.8 },
    outOfRange: `Enter a GPA between 0.1 and ${max}, or leave it blank if your school uses another scale.`,
  });
  const questions: Question[] = [
    gpa("unweightedGpa", "Unweighted GPA", 4, "What's your unweighted GPA? That's the one out of 4.0.", "3.7"),
    gpa("weightedGpa", "Weighted GPA", 6, "And your weighted GPA, if your school has one?", "4.2"),
    { kind: "number", key: "apCount", label: "Number of APs", ask: "How many AP or IB classes have you taken, counting this year?", placeholder: "3", min: 0, max: 25, dial: { from: 0, to: 25, step: 1, start: 3 }, outOfRange: "Enter a whole number from 0 to 25." },
  ];
  if (under) {
    questions.push({ kind: "longtext", key: "schoolNote", label: "Anything else?", ask: "Anything else about school I should know?", placeholder: "Bio is my favorite class. Freshman fall was rough." });
  } else {
    questions.push(
      majorsQuestion(draft, "Major", "What do you want to study? Pick as many as you like."),
      { kind: "number", key: "sat", label: "SAT (optional)", ask: "Have you taken the SAT? If so, what did you get?", placeholder: "1320", min: 400, max: 1600, dial: { from: 400, to: 1600, step: 10, start: 1100 }, outOfRange: "SAT scores run from 400 to 1600." },
      { kind: "number", key: "act", label: "ACT (optional)", ask: "How about the ACT?", placeholder: "29", min: 1, max: 36, dial: { from: 1, to: 36, step: 1, start: 22 }, outOfRange: "ACT scores run from 1 to 36." }
    );
  }
  return {
    id: "school", name: "School", scene: "school",
    title: "How is school going for you?",
    blurb: under ? "Rough numbers are fine. Leave blank anything you don't know." : "Your odds come from these numbers, so the more you add, the better they get.",
    kai: under ? "You have years to move these numbers." : "No judgment. I just need something to work with.",
    questions,
  };
}

function majorsQuestion(draft: Draft, label: string, ask: string): Question {
  const suggested = suggestMajors([...draft.interests, ...draft.hobbies, ...draft.activities]);
  const names = (field: "stem" | "humanities") => MAJOR_LIST.filter((m) => m.field === field && !suggested.includes(m.name)).map((m) => m.name);
  return {
    kind: "tags", key: "majors", label, ask,
    groups: [...(suggested.length ? [{ label: "Goes with what you picked", options: suggested }] : []), { label: "STEM", options: names("stem") }, { label: "Humanities", options: names("humanities") }],
    addLabel: "Other",
  };
}

function underclassSteps(draft: Draft): Step[] {
  const steps: Step[] = [
    {
      id: "welcome", name: "Welcome", scene: "timeline", title: "Welcome", kai: "This is where you'll plan everything. Let's fill it in.",
      welcome: {
        heading: "Let's set up a timeline for you",
        body: "A few questions about you, then you'll get a plan for the rest of high school. You have time, so there are no wrong answers.",
        button: "Let's go",
      },
      questions: [],
    },
    interestStep(true),
    {
      id: "sense", name: "Direction", scene: "think",
      title: "Do you know what you would like to study?",
      kai: "Most people your age don't. Both answers are good ones.",
      questions: [{
        kind: "choice", key: "knowsMajor", label: "Your answer", ask: "Do you know what you'd like to study in college?",
        required: "Pick one to continue.",
        options: [
          { value: "no", label: "No", hint: "I don't even know what a major is" },
          { value: "yes", label: "Yes", hint: "I have an idea, or a rough sense" },
        ],
      }],
    },
  ];
  if (draft.knowsMajor === "no") {
    steps.push({
      id: "broad", name: "Broad", scene: "fork",
      title: "Let's start broad",
      blurb: "A major is the subject you spend the most time on in college. Most fall into one of two groups.",
      kai: "Which one sounds more like a good day to you?", note: CHANGE_NOTE,
      questions: [{
        kind: "choice", key: "field", label: "Pick a side", ask: "A major is the subject you focus on in college. Which of these sounds more like you?",
        required: "Pick one to continue. You can change it later.",
        options: [
          { value: "stem", label: "STEM", hint: "Science, technology, engineering and math. Testing ideas, building things and solving problems with a right answer." },
          { value: "humanities", label: "Humanities", hint: "People, ideas and how we live. Reading, writing, art, business, history and questions with more than one answer." },
        ],
      }],
    });
    if (draft.field) {
      const label = draft.field === "stem" ? "STEM" : "humanities";
      steps.push({
        id: "common", name: "Majors", scene: "majors",
        title: `Here are common ${label} majors`,
        blurb: "Tap any that make you curious.",
        kai: "Curious is enough. You're not signing anything.", note: CHANGE_NOTE,
        questions: [{
          kind: "tags", key: "majors", label: "Majors", ask: `Here are some common ${label} majors. Do any make you curious?`,
          groups: [{ options: MAJOR_LIST.filter((m) => m.field === draft.field && m.common).map((m) => m.name) }],
        }],
      });
    }
  }
  if (draft.knowsMajor === "yes") {
    steps.push({
      id: "majors", name: "Majors", scene: "majors",
      title: "What major would you like?",
      blurb: "Pick as many as you like.",
      kai: "Good. Knowing early gives you more time to try it out.",
      questions: [majorsQuestion(draft, "Majors", "What are you thinking of studying? Pick as many as you like.")],
    });
  }
  steps.push(schoolStep(draft), {
    id: "goal", name: "Goal", scene: "goal",
    title: "Is there something specific you would like to do in high school?",
    blurb: "For example: make an app, enter a math competition, or intern at a law firm.",
    kai: "Say it out loud and I'll put it on your timeline.",
    questions: [{
      kind: "longtext", key: "goal", label: "Your goal", ask: "Last one. Is there something specific you'd like to do in high school? Make an app, enter a math competition, intern at a law firm?",
      placeholder: "Make an app for my school's tutoring club",
    }],
  });
  return steps;
}

function upperclassSteps(draft: Draft): Step[] {
  const sure = draft.comfort === "sure";
  const legacyQuestions: Question[] = [
    {
      kind: "text", key: "legacy", label: "Family colleges", ask: "Did a parent or grandparent graduate from a college you might apply to? Which one?",
      placeholder: "Boston College (mom)", hint: "Some private colleges give a small boost to children of graduates. Leave blank if none.",
    },
  ];
  if (draft.comfort !== "none") {
    legacyQuestions.push({
      kind: "longtext", key: "considering", label: sure ? "Colleges you're considering" : "Any colleges on your mind? (optional)",
      ask: sure ? "Which colleges are you considering?" : "Any colleges on your mind already?",
      placeholder: "University of Michigan, Purdue", hint: "Separate them with commas. We'll put them on your list.",
    });
  }
  return [
    {
      id: "welcome", name: "Welcome", scene: "belong", title: "Welcome", kai: "This will be your home base. First, let's get your list.",
      welcome: {
        heading: "Let's find where you belong",
        body: "Answer a few questions and you'll get a list of reach, target and safety colleges. It takes about three minutes, and you don't need an account.",
        button: "Find my colleges",
      },
      questions: [],
    },
    {
      id: "comfort", name: "Starting point", scene: "think",
      title: "How much thought have you given to this?",
      kai: "Wherever you are is a fine place to start.",
      questions: [{
        kind: "choice", key: "comfort", label: "Your answer", ask: "How much thought have you given to college so far?",
        required: "Pick one to continue.",
        options: [
          { value: "none", label: "Zero thought", hint: "Start me from scratch" },
          { value: "some", label: "Eh, it's in the back of my mind", hint: "I have a few ideas" },
          { value: "sure", label: "Easy, I know exactly where I want to apply", hint: "Check my list for me" },
        ],
      }],
    },
    interestStep(false),
    {
      id: "legacy", name: "Family", scene: "legacy",
      title: sure ? "Your family, and your list so far" : "Did anyone in your family go to college?",
      kai: "Most people leave the first one blank, and that's fine.",
      questions: legacyQuestions,
    },
    {
      id: "preferences", name: "Preferences", scene: "preferences",
      title: "What should college feel like?",
      blurb: "Tap what matters. Skip what doesn't.",
      kai: "You'll live there for four years, so the weather counts.",
      questions: [
        { kind: "choice", key: "weather", label: "Weather", ask: "What kind of weather do you want?", options: [
          { value: "warm", label: "Warm all year" }, { value: "mild", label: "Mild" }, { value: "seasons", label: "Four seasons" }, { value: "snowy", label: "Proper snow" },
        ] },
        { kind: "tags", key: "regions", label: "Location", ask: "Which parts of the country?", groups: [{ options: ["Northeast", "South", "Midwest", "West"] }] },
        { kind: "tags", key: "sizes", label: "Size", ask: "How big a college?", hint: "Small is under 5,000 students. Large is over 15,000.", groups: [{ options: ["Small", "Medium", "Large"] }] },
        { kind: "tags", key: "settings", label: "Setting", ask: "City, suburb or somewhere quieter?", groups: [{ options: ["Urban", "Suburban", "Rural"] }] },
        { kind: "choice", key: "costMatters", label: "Is cost a big factor?", ask: "Is cost a big factor for you?", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] },
      ],
    },
    schoolStep(draft),
  ];
}

export function getSteps(draft: Draft, now: Date = new Date()): Step[] {
  const about = aboutStep(draft, now);
  if (!draft.grade) return [about];
  return [about, ...(isUnderclassman(draft) ? underclassSteps(draft) : upperclassSteps(draft))];
}

export interface ChatItem {
  step: Step;
  question: Question;
  /** A welcome step has no question, so chat says it before the next one. */
  intro?: string;
}

export function getChatItems(steps: Step[]): ChatItem[] {
  let intro: string | undefined;
  return steps.flatMap((step) => {
    if (step.welcome) {
      intro = `${step.welcome.heading}. ${step.welcome.body}`;
      return [];
    }
    return step.questions.map((question) => {
      const item = { step, question, intro };
      intro = undefined;
      return item;
    });
  });
}

export function firstName(draft: Draft): string {
  return draft.fullName.trim().split(/\s+/)[0] ?? "";
}

export function isTooYoung(draft: Draft): boolean {
  const age = toNumber(draft.age);
  return age !== null && age >= 5 && age < MIN_AGE;
}

export function isAnswered(question: Question, draft: Draft): boolean {
  const value = draft[question.key];
  return Array.isArray(value) ? value.length > 0 : value.trim() !== "";
}

export function questionError(question: Question, draft: Draft): string | null {
  if (!isAnswered(question, draft)) return question.required ?? null;
  if (question.kind === "number") {
    const n = toNumber(draft[question.key]);
    if (n === null || n < question.min || n > question.max) return question.outOfRange;
    if (!question.decimals && !Number.isInteger(n)) return question.outOfRange;
  }
  if (question.kind === "choice" && !question.options.some((o) => o.value === draft[question.key])) {
    return question.required ?? "Pick one of the options.";
  }
  return null;
}

export function stepErrors(step: Step, draft: Draft): Partial<Record<DraftKey, string>> {
  const errors: Partial<Record<DraftKey, string>> = {};
  for (const q of step.questions) {
    const error = questionError(q, draft);
    if (error) errors[q.key] = error;
  }
  return errors;
}

/** The first problem anywhere in the flow, or null when the draft can be saved. */
export function firstProblem(draft: Draft, now: Date = new Date()): { step: number; message: string } | null {
  if (isTooYoung(draft)) return { step: 0, message: `Kairos is for students ${MIN_AGE} and older.` };
  const steps = getSteps(draft, now);
  for (let i = 0; i < steps.length; i++) {
    const message = Object.values(stepErrors(steps[i], draft))[0];
    if (message) return { step: i, message };
  }
  return null;
}

/** Applies one answer, clearing anything that no longer fits it. */
export function applyAnswer<K extends DraftKey>(draft: Draft, key: K, value: Draft[K], now: Date = new Date()): Draft {
  const next = { ...draft, [key]: value };
  if (key === "grade") next.classOf = String(gradYear(value as string, now));
  if ((key === "knowsMajor" || key === "field") && draft[key] !== value) next.majors = [];
  if (key === "knowsMajor" && value === "yes") next.field = "";
  if (key === "comfort" && value === "none") next.considering = "";
  return next;
}
