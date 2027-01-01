import { expect, type Page, test } from "@playwright/test";
import { STUDENTS, type TestStudent } from "../fixtures/students";
import { getChatItems, getSteps, type Question } from "../../src/lib/onboarding/flow";
import { isUnderclassman } from "../../src/lib/onboarding/draft";

// Runs the 20 test students through onboarding as a visitor would. Needs only
// a running app: results come before sign-up, so no account is used.
test.describe.configure({ mode: "parallel" });

/** Returns false when this student leaves the question blank. */
async function answer(page: Page, question: Question, { draft }: TestStudent): Promise<boolean> {
  const value = draft[question.key];
  if (value.length === 0) return false;
  const field = page.locator("form");
  if (question.kind === "choice") {
    const option = question.options.find((o) => o.value === value);
    await field.getByRole("group", { name: question.label }).getByText(option!.label, { exact: true }).click();
  } else if (question.kind === "tags") {
    const group = field.getByRole("group", { name: question.label });
    for (const item of value as string[]) {
      if (question.groups.some((g) => g.options.includes(item))) await group.getByRole("button", { name: item, exact: true }).click();
      else {
        await group.getByLabel(question.addLabel!).fill(item);
        await group.getByLabel(question.addLabel!).press("Enter");
        await expect(group.getByRole("button", { name: item, exact: true })).toHaveAttribute("aria-pressed", "true");
      }
    }
  } else await field.getByLabel(question.label, { exact: true }).fill(value as string);
  return true;
}

export async function completeOnboarding(page: Page, student: TestStudent) {
  const { draft, mode } = student;
  const submit = page.locator("form button[type=submit]");
  await page.goto("/onboarding");
  await page.getByRole("button", { name: mode === "form" ? /^Form/ : /^Chat/ }).click();
  const steps = getSteps(draft);
  if (mode === "form") {
    for (const step of steps) {
      await expect(page.getByRole("heading", { level: 1, name: step.welcome?.heading ?? step.title })).toBeVisible();
      let answered = false;
      for (const question of step.questions) answered = await answer(page, question, student);
      // A screen with one choice moves on by itself.
      if (!(answered && step.questions.length === 1 && step.questions[0].kind === "choice")) await submit.click();
    }
  } else {
    const log = page.getByRole("log");
    for (const { question } of getChatItems(steps)) {
      await expect(log.getByText(question.ask)).toBeVisible();
      const answered = await answer(page, question, student);
      if (!(answered && question.kind === "choice")) await submit.click();
    }
  }
}

for (const student of STUDENTS) {
  test(student.label, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await completeOnboarding(page, student);
    const under = isUnderclassman(student.draft);
    await expect(page.getByText(under ? "Like your timeline?" : "Like your list?")).toBeVisible();
    expect(await page.locator("main li").count()).toBeGreaterThanOrEqual(8);

    // A refresh brings back the same result.
    const before = await page.locator("main h1").innerText();
    await page.reload();
    await expect(page.locator("main h1")).toHaveText(before.replace(/\s+/g, " "));
    await expect(page.getByRole("link", { name: "Sign up to save it" })).toHaveAttribute("href", "/signup");
    expect(errors).toEqual([]);
  });
}

test("under 14 stops kindly and keeps nothing", async ({ page }) => {
  await page.goto("/onboarding");
  await page.getByRole("button", { name: /^Form/ }).click();
  await page.getByLabel("Name", { exact: true }).fill("Young Visitor");
  await page.getByLabel("Age", { exact: true }).fill("12");
  await page.getByText("Freshman", { exact: true }).click();
  await page.locator("form button[type=submit]").click();
  await expect(page.getByText("You're early")).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("Young Visitor");
});

test("required answers are asked for, back keeps answers, and modes can be switched midway", async ({ page }) => {
  await page.goto("/onboarding");
  await page.getByRole("button", { name: /^Form/ }).click();
  const next = page.locator("form button[type=submit]");
  await next.click();
  await expect(page.getByText("Add your name to continue.")).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("Sam");
  await page.getByLabel("Age", { exact: true }).fill("16");
  await page.getByText("Junior", { exact: true }).click();
  await next.click();
  await next.click();
  await page.getByText("Zero thought").click();
  await page.getByRole("button", { name: "Science", exact: true }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await next.click();
  await expect(page.getByRole("button", { name: "Science", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Switch to chat" }).click();
  await expect(page.getByRole("log").getByText("What are you into?")).toBeVisible();
  await expect(page.getByRole("button", { name: "Science", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("log").getByText("How much thought have you given")).toBeVisible();
});

test("a failed result can be retried without retyping", async ({ page }) => {
  let fail = true;
  await page.route("**/api/onboarding/preview", (route) => (fail ? route.abort() : route.continue()));
  await completeOnboarding(page, STUDENTS[7]);
  await expect(page.getByText("That didn't work")).toBeVisible();
  fail = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Like your list?")).toBeVisible();
});

test("works when the browser blocks storage", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Blocked", "SecurityError"); } });
  });
  await completeOnboarding(page, STUDENTS[0]);
  await expect(page.getByText("Like your timeline?")).toBeVisible();
});

test("playing with the numbers moves the odds, and favorites follow to sign-up", async ({ page }) => {
  await completeOnboarding(page, STUDENTS[10]);
  const odds = async () => (await page.locator("main li summary").allInnerTexts()).join("\n");
  await expect(page.getByText("Like your list?")).toBeVisible();
  const before = await odds();
  await page.getByLabel("What-if GPA slider").fill("3.9");
  expect(await odds()).not.toBe(before);
  await page.getByRole("button", { name: "Back to my numbers" }).click();
  await expect.poll(odds).toBe(before);

  const hearts = page.getByRole("button", { name: /^Favorite / });
  await hearts.nth(0).click();
  await hearts.nth(1).click();
  await expect(page.getByText("Keep your 2 favorites?")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Keep your 2 favorites?")).toBeVisible();
  await page.getByRole("link", { name: "Sign up to save it" }).click();
  await expect(page.getByRole("heading", { name: "Test, let's save your list" })).toBeVisible();
  await expect(page.getByText(/2 favorites/)).toBeVisible();
  // Name and age were already given.
  await expect(page.locator("#signup-name")).toHaveCount(0);
  await expect(page.getByRole("checkbox")).toHaveCount(0);
});

test("finished timeline steps can be checked off and are remembered", async ({ page }) => {
  await completeOnboarding(page, STUDENTS[3]);
  await page.getByRole("button", { name: /^Done: / }).first().click();
  await expect(page.getByText("1 done already. Keep going?")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: /^Done: / }).first()).toHaveAttribute("aria-pressed", "true");
});

test("a grade tapped on the landing page carries over, and a return visit picks up the thread", async ({ page }) => {
  await page.goto("/onboarding?grade=Senior");
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByRole("button", { name: /^Form/ }).click();
  await expect(page.getByRole("radio", { name: "Senior" })).toBeChecked();
  await page.getByLabel("Name", { exact: true }).fill("Sam Lee");
  await page.getByLabel("Age", { exact: true }).fill("17");
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("heading", { name: "Let's find where you belong" })).toBeVisible();
  await page.goto("/onboarding");
  await expect(page.getByText("Welcome back, Sam.")).toBeVisible();
});

test("the keyboard can browse choices without being moved on", async ({ page }) => {
  await page.goto("/onboarding?grade=Junior");
  await page.getByRole("button", { name: /^Form/ }).click();
  await page.getByLabel("Name", { exact: true }).fill("Sam");
  await page.getByLabel("Age", { exact: true }).fill("16");
  await page.locator("form button[type=submit]").click();
  await page.getByRole("button", { name: "Find my colleges" }).click();
  await page.getByRole("radio").first().focus();
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(900);
  await expect(page.getByRole("heading", { name: "How much thought have you given to this?" })).toBeVisible();
});

test("signing up without onboarding still asks for a name and an age check", async ({ page }) => {
  await page.goto("/signup");
  await expect(page.getByRole("heading", { name: "Create your free account" })).toBeVisible();
  await page.getByLabel("Full Name").fill("Sam Lee");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Password", { exact: true }).fill("not-a-real-one");
  await page.getByRole("button", { name: "Sign Up" }).click();
  await expect(page.getByText("Please confirm you are 14")).toBeVisible();
});

test("the leaked-password check can be reached before signing in", async ({ request, baseURL }) => {
  const res = await request.post("/api/auth/check-password", { data: {}, headers: { origin: baseURL! }, maxRedirects: 0 });
  expect(res.status()).toBe(400);
});
