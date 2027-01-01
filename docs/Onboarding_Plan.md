# Onboarding plan

Built from the handwritten deliverables page (crossed-out items included) and both wireframe sets.
Work runs top to bottom. Each box is ticked only once it has been checked in the running app or by a test.

## 1. Onboarding screens

- [x] Landing page: About, Log In, Get Started, Kai saying hello
- [x] Shared start: form or chat, then quick info
- [x] Freshman/sophomore route, ending in a personalized timeline
- [x] Junior/senior route, ending in a reach/target/safety list
- [x] Sign up **after** the result, and save everything the student entered

## 2. Graphics

- [x] Kai: one character, drawn in code, with a pose for each screen
- [x] Kai's story, tied into the screens
- [x] Onboarding colors matched to the app's palette

## 3. Code efficiency

- [x] Match list and first timeline appear without waiting on AI
- [x] Shorter AI work on the Matches page
- [x] *(crossed out)* Narrative builder: less bulky, easier to digest
- [x] *(crossed out)* Narrative builder: interactive, not just writing bullet points

## 4. Reliability

- [x] Same student in, same list out. No chance involved in odds or tiers
- [x] Odds use several years of admission rates, not one
- [x] If AI fails, the student still gets a personal list

## 5. Edge cases

- [x] 20 test students run through the whole flow

All of this was checked on a local copy with a stand-in database and no live AI. It still needs one run against the real Supabase and Anthropic accounts.

To run the 20 students again: `npm test` for the lists and timelines, and `npx playwright test onboarding` for the screens. Their answers are in `tests/fixtures/students.ts`.

## 6. Make it fun, and worth finishing

The idea: every tap should change something the student can see, and the result should be something to play with before we ask for an account. Ranked by how much each should help sign-ups.

1. [x] **Result you can play with.** Drag your GPA or SAT and watch the odds move, using the real formula
2. [x] **Something to lose by leaving.** Heart colleges, or check off steps you've already done. Both carry over into the account
3. [x] **See it building.** Juniors watch the number of fitting colleges change. Freshmen watch their own plan fill in
4. [x] **Kai reacts** to what you actually answered, in the form and in chat
5. [x] **Less typing.** Sliders for numbers, a map for location, and one-question screens that move on when you tap
6. [x] **Sign-up that remembers you.** It names what you're saving, puts Google first, and doesn't ask for your name or age again
7. [x] **Start from the landing page.** Tap your grade to jump in
8. [x] **Pick up where you left off**, with a welcome back
9. [x] **Measure it.** Events for each step, the result, hearts, sliders and sign-up, so you can see where people stop

Left out on purpose: countdowns, fake "only 2 spots left" messages, hiding the result behind sign-up, and made-up student numbers. The users are 14 to 18, and tricks like that cost trust.

## Waiting on Ari

- Comparing results with Kollegio and CollegeVine needs accounts on both sites. The 20 test students are written so the same answers can be typed in there.
- Shipping to mobile: `mobile/` is already an Expo app. It needs Apple and Google developer accounts, and its sign-up should open this web onboarding.

---

## What each screen is

### Everyone

| # | Screen | Contents |
|---|---|---|
| 1 | Landing | About, Log In, Get Started. "Kairos. The perfect tool to help you get into college. Free to start." Kai waves hello |
| 2 | Question setup | "How do you want to proceed?" Form or chat. Each says why you would pick it (answers the "Why?" note) |
| 3 | Quick info | "Tell us about yourself": name, age, grade, class of |

Grade decides the route. "Pick username" was crossed out, so it is not built.

### Freshman and sophomore

| # | Screen | Contents |
|---|---|---|
| 4 | Guided onboarding | Welcome, with the app's sidebar. "Let's set up a timeline for you" |
| 5 | Personal info | Hobbies, sports, ECs, misc. Worded so students think about their interests and how they link |
| 6 | Get a sense | "Do you know what you would like to study?" No → A, Yes → B |
| 7A | Broad | STEM or humanities, each with a short description. "Remember, this can change as time goes on" |
| 8A | Common majors | Depends on the pick in 7A. Same reminder |
| 7B | List of majors | STEM, humanities, other |
| 9A / 8B | School | "How is school going for you?" Unweighted, weighted, number of APs, misc |
| 10A / 9B | Anything specific | "Is there something specific you would like to do in high school?" |
| End | Timeline | Both routes end in a personalized timeline |

### Junior and senior

| # | Screen | Contents |
|---|---|---|
| 4 | Guided onboarding | Welcome, with the app's sidebar. "Let's find where you belong" |
| 5 | Comfort level | "How much thought have you given to this?" Zero / back of my mind / I know exactly |
| 6 | Personal info | Moved here, as the "Later" arrow shows. It also fixes the "odd transition" |
| 7 | Legacy | Everyone: legacy. "I know exactly" also gets considerations |
| 8 | Preferences | Weather, location, size, misc. Tap boxes, no typing |
| 9 | Academics | Unweighted GPA, weighted GPA, number of APs, major |
| 10 | Loading | "Finding schools", with a progress bar |
| 11 | List | Reach, target, safety, with the sidebar |
| 12 | Sign up | "Like your list? Sign up to save it and use other features" |

### Where the notes left room

- **Back of my mind** had no screen of its own. It gets legacy plus an optional considerations box.
- **Chat** asks the same questions as the form, one at a time, with Kai. It is scripted, so it is instant and never misreads an answer.
- **Test scores** are not in the wireframes, but they change the odds a lot, so Academics has an optional SAT/ACT box.
- **Age** under 14 stops the flow politely and stores nothing, because sign-up already requires 14.
