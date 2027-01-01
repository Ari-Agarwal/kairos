import { type Draft, EMPTY_DRAFT, parseDraft } from "./draft";

// Keeps an unfinished onboarding in this browser, so a refresh, a closed tab
// or the trip through sign-up doesn't lose anything. Expires after a week.

const KEY = "kairos_onboarding_v1";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export type Mode = "form" | "chat";

export interface Session {
  draft: Draft;
  mode: Mode | null;
  /** The step they're on, and which question within it (chat only). */
  stepId: string;
  question: number;
  finished: boolean;
  refCode: string;
  /** How many colleges or steps the result had, so sign-up can name it. */
  resultCount: number;
}

export const NEW_SESSION: Session = { draft: EMPTY_DRAFT, mode: null, stepId: "about", question: 0, finished: false, refCode: "", resultCount: 0 };

export function parseSession(raw: string | null, now: number = Date.now()): Session | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const s = value as Record<string, unknown>;
    if (typeof s.savedAt !== "number" || now - s.savedAt > MAX_AGE_MS) return null;
    return {
      draft: parseDraft(s.draft),
      mode: s.mode === "form" || s.mode === "chat" ? s.mode : null,
      stepId: typeof s.stepId === "string" ? s.stepId : "about",
      question: typeof s.question === "number" && Number.isInteger(s.question) && s.question >= 0 ? s.question : 0,
      finished: s.finished === true,
      refCode: typeof s.refCode === "string" ? s.refCode : "",
      resultCount: typeof s.resultCount === "number" && Number.isInteger(s.resultCount) && s.resultCount > 0 ? s.resultCount : 0,
    };
  } catch {
    return null;
  }
}

// Storage can be blocked or full (private windows, strict settings). Losing
// the ability to resume is fine; breaking onboarding isn't.
export function readRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export const loadSession = (): Session | null => parseSession(readRaw());

export function saveSession(session: Session): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...session, savedAt: Date.now() }));
  } catch {
    /* see above */
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* see above */
  }
}
