# Lucide: spec

Status: agreed with the user on 28 November 2026, at the end of a grilling session. This file is the source of truth for the build. `PLAN.md` and `IDEES.md` are history, in French.

## In one sentence

Lucide is a 5-minute check-up in the Alan app that protects your memory. It tests what your watch can't measure (hearing, vision), reads what it can (your steps), and turns the result into the care Alan covers.

Hook: **"Nearly half of dementia cases are linked to 14 risk factors you can change. Your watch can't hear the biggest one."**

## Who it is for

Alan members aged 45 to 65. A caregiver mode comes later.

## Principles

1. **Prevention, not diagnosis.** Lucide acts on risk factors (primary prevention). No memory test: spotting early decline is for later, with a doctor in the loop. Neither the HAS (2011) nor the USPSTF (2020) recommends screening people without symptoms (`docs/FACTS.md`).
2. **Every result ends with two things**: the doctor to see, and what Alan reimburses.
3. **Assertive tone.** We sell Alan's products with confidence: "Your glasses are €0 at Alan Shop", "Find an ENT on Alan Map". Two accuracy rules only: every figure comes from `docs/FACTS.md`, every Alan service from `docs/ALAN.md`. We never claim a service Alan doesn't have.
4. **The code decides, Claude writes.** Thresholds, lever statuses, priorities and reimbursements are computed in code. Claude only turns these facts into text.
5. **No personal risk percentage.** The Lancet shares are population figures: we show a lever's share of dementia cases, never "your risk".
6. **Product first.** The tests are good enough for a demo. No disclaimer lines and no "X, not Y" phrasing in the UI (user's decision, 28 November).
7. **English everywhere in the product**: UI, test digits, copy, README. French official terms keep a short gloss: "100 % Santé (France's zero out-of-pocket scheme)".
8. **Mic and webcam stay in the browser.** Only scores and answers reach the server and Claude. One exception, on request: the fall-prevention photo goes to Claude when the member taps "Ask Claude what to change" (resized, sent once, never stored; `server/routes/roomCheck.ts`).

## The 14 levers

From the Lancet Commission 2024, table 1 (`docs/FACTS.md`, section 1). Total: 45.3 %, shown as 45 %. Ordered by share, as on the circle.

| id | Lever | Share | Life stage | How Lucide fills it |
|---|---|---|---|---|
| `hearing` | Hearing loss | 7.0 % | midlife | hearing test |
| `ldl` | High LDL cholesterol | 6.9 % | midlife | questionnaire |
| `isolation` | Social isolation | 4.6 % | late life | questionnaire |
| `education` | Less education | 4.5 % | early life | questionnaire |
| `depression` | Depression | 3.0 % | midlife | questionnaire |
| `tbi` | Traumatic brain injury | 2.9 % | midlife | questionnaire |
| `pollution` | Air pollution | 2.6 % | late life | air quality where you live |
| `inactivity` | Physical inactivity | 2.4 % | midlife | watch steps (Thryve) |
| `smoking` | Smoking | 2.3 % | midlife | questionnaire |
| `diabetes` | Diabetes | 2.3 % | midlife | questionnaire |
| `vision` | Untreated vision loss | 2.2 % | late life | vision test |
| `hypertension` | Hypertension | 2.2 % | midlife | questionnaire |
| `obesity` | Obesity | 1.4 % | midlife | questionnaire (BMI) |
| `alcohol` | Excessive alcohol | 1.0 % | midlife | questionnaire |

Midlife means 18 to 65 in the 2024 report, late life over 65.

Each lever has a status: `green` (fine), `orange` (act on it) or `unknown` (not filled in, or "I don't know").

Sleep is not one of the 14 levers. It appears on the watch screen as a side signal.

## The flow

| # | Screen | What happens | Sets |
|---|---|---|---|
| 0 | Welcome | the hook, the circle with 14 grey levers, the member card ("Connected to your watch via Thryve"), "Start your check-up" | |
| 1 | Your watch | steps per week over 2025 with the two thresholds of the dementia study, sleep per week as a side signal | `inactivity` |
| 2 | Your hearing | digits in noise with headphones, about 2 minutes | `hearing` |
| 3 | Hear your future | a one-minute beep test gives the ears' age (ISO 7029 medians), compared with people the member's age today and at 70; then the restaurant clip (or the live mic) as the member's own ears would hear it at 70, then "With hearing aids" | |
| 4 | Your vision | card calibration, tumbling E at 1 m, then the room through a cataract and "After surgery" | `vision` |
| 5 | The rest | one-tap cards for the other levers, plus the air where you live | the 10 others |
| 6 | Your result | the coloured circle and the 3 priority actions, written by Claude | |

The demo members, from the Thryve data:
- **Marc Dubois** (U0211), the default: a man aged 50 to 59 (Garmin), 3,372 steps a day on average.
- **Claire Moreau** (U0875): a woman aged 50 to 59 (Fitbit), 3,796 steps a day, 6.1 h of sleep, 41 % short nights.

The names are fictional. The app opens on a sign-in screen: one tap continues as Marc or Claire, or the visitor signs in or creates an account. Accounts stay in the browser (no backend), and a new account gets a Thryve watch profile picked from its email (`src/members.ts`). The UI shows names, never member ids.

A hidden picker opens any of the 1,000 members: `?member=U0123` in the URL, or a long press on the member card.

## Fall prevention

The welcome screen opens optional health checks. The fall prevention check for older members reuses the vision check and any walking activity already in the member's check-up.

The member reviews a photo of a route they use often. The demo shows annotated hallway and bathroom photos. For personal photos, OWL-ViT runs in the browser and names objects to verify in person. SlimSAM uses the detection boxes to trace each visible object. Each suggestion explains why the object may get in the way and how to clear the route. The member confirms objects and can add the checklist to their care summary. Lighting, slippery surfaces, step edges and the need for a grab bar are checked in person. The photo stays in browser memory.

Members who report more than one fall in the past year are directed to their GP. Use the sources in `docs/FACTS.md` for the home checklist and the GP referral.

The same screen has a helper-operated Timed Up and Go stopwatch. The helper confirms the path is clear before starting. The checklist records the time in seconds for discussion with a clinician.

## Other health checks

- **Blood pressure and heart health.** Enter an average from a home cuff log or view a separate sample. A raised saved average flags blood pressure for review in the memory check. A history already reported in the questionnaire is preserved. The member can download the average to bring with the original home log.
- **Type 2 diabetes.** Use the eight-item Assurance Maladie FINDRISC questionnaire and reuse the BMI from the memory check if available. Confirmed diabetes follows the member's existing care plan. A FINDRISC result prompts a discussion with the GP about fasting blood glucose.
- **Sleep and breathing.** Reuse Thryve's recorded sleep duration as context. Ask about snoring, observed breathing pauses and daytime sleepiness, and direct people who report symptoms to their GP.

## Rules in code

All are provisional, to review with an Alan doctor (issue 12). Each constant sits in a `rules.ts` next to its screen and cites its source.

| Lever | Orange when | Source |
|---|---|---|
| `inactivity` | mean daily steps over the member's last 90 days below 3,826. Label "optimal" from 9,826 | del Pozo Cruz, JAMA Neurology 2022 (FACTS 4) |
| `hearing` | threshold (SRT) above −7.5 dB SNR: 3 dB worse than the French reference for normal hearing (−10.5 dB). Our own rule | Jansen 2010 (FACTS 6b) |
| `vision` | acuity worse than 5/10 (logMAR above 0.3) | WHO definition of visual impairment (FACTS 8a) |
| `pollution` | mean PM2.5 over the last 12 months above 5 µg/m³, the WHO annual guideline (Open-Meteo, CAMS data) | WHO 2021; Lancet 2024 (FACTS) |
| `obesity` | BMI of 30 or more | WHO definition |
| `alcohol` | more than 21 UK units a week, about 2 to 3 drinks a day | Lancet 2024 (FACTS 1) |
| `depression` | PHQ-2 score of 3 or more (2 questions) | Kroenke 2003 |
| others | "yes" to the risk question; "I don't know" gives `unknown` | |

Priority actions: the orange levers sorted by share, then the unknown levers sorted by share, top 3.

## Care pathways

Coded facts per lever, taken from `docs/ALAN.md` and `docs/FACTS.md`. Claude writes the text from these and nothing else.

| Lever | Who to see | Alan service (button) | What Alan covers |
|---|---|---|---|
| `hearing` | an ENT doctor, or a GP trained in otology: only they can write the first hearing-aid prescription | "Find an ENT on Alan Map" (fees and reimbursement estimate), or "Ask Mo" | class I hearing aids at €0 (100 % Santé: €950 cap per ear, €240 from the Sécurité sociale, €710 from the complementary), renewable every 4 years |
| `vision` | an eye exam with an ophthalmologist | "Shop €0 glasses at Alan Shop", or a partner optician (15 % off class B frames, up to 20 % off lenses); Mo follows up after the exam | class A glasses at €0 (100 % Santé), renewable every 2 years |
| `inactivity` | nobody: start walking | "Join an Alan Play step challenge" | goal 3,826 steps a day, then 9,826 |
| `ldl`, `hypertension`, `diabetes` | a GP for a blood test and a blood-pressure check | "Book a video consultation at Alan Clinic"; or Alan Precision (80+ biomarkers, from €249) | |
| `depression`, `isolation` | a psychologist | the Mental space in the app, psychologists at Alan Clinic | |
| `smoking`, `alcohol` | a GP | Alan Clinic | |
| `obesity` | a dietitian | Alan's nutrition space (dietitian chat) | |
| `pollution` | nobody | tips to cut exposure | |
| `education`, `tbi` | nobody | tips (keep learning, wear a helmet) | |

Safe wordings: "Alan contracts include the 100 % Santé baskets" (not "contrats responsables"). No figure about Alan Clinic: Alan's own pages disagree.

Every button opens a real Alan page in a new tab (`src/ui/alan.tsx`, checked in `docs/ALAN.md`). Alan Map uses `alan.com/map`, an app link that opens the map in the Alan app on a phone.

## Claude on Bedrock

- `POST /api/pathway` receives the member (age band, sex), the lever statuses and the 3 priority actions. The server adds the coded pathway facts and calls Claude Sonnet on Amazon Bedrock with a structured output: `{ headline, actions: [{ leverId, title, why, steps, alanCovers, cta }] }`.
- English, assertive, short. No figure that is not in the input. No personal risk percentage.
- Configuration from the environment (issue 02): `ANTHROPIC_BASE_URL`, the Qovery AI gateway that serves Claude on Bedrock; `ANTHROPIC_API_KEY`, the team's **App key** (its own $30 budget, kept for the deployed app; the Coding key is for Claude Code on laptops); `CLAUDE_MODEL`, the gateway's model alias (`claude-sonnet`, or `claude-haiku` for speed).
- If the key is missing or the call fails, a template built from the same facts is used, so the demo never breaks.

## Tech

- **Frontend**: React 19, TypeScript, Vite, Tailwind 4, Vitest, npm, Node 24 (Pulsar's stack). One page per screen (History API: `/`, `/tests`, `/tests/<id>`, `/prevention/falls`, `/result`), responsive (phone and desktop). Art direction: the style of rio.vignemale.com: white page, a grey rounded hero panel, Inter with tight-tracked weight-500 titles in two tones (a grey line, then a black one), light body text, mono uppercase section labels followed by a hairline, pill-shaped nav and controls, a black button with a white arrow square, no shadows or gradients. Shared pieces in `src/ui/`. Charts in hand-written SVG.
- **Server**: Node 24 with Hono. It serves the built app and `/api/*`, and `/healthz` for Qovery. The port comes from `PORT` (default 8080).
- **Watch data**: `scripts/build-watch-summary.ts` turns the local Thryve files (`data/thryve/`, from the release `thryve-data`) into `server/data/watch-summary.json`. The repository is public, so neither the Thryve files nor this summary are ever committed (both are git-ignored, and they were removed from the history on 28 November). The Docker image writes two made-up demo members instead (`scripts/watch/build-deploy-demo.ts`). It holds weekly means, not the raw files. The code keeps Thryve's data type IDs (1000 Steps, 2000 SleepDuration, 3030 VO2max) so that the live Thryve API can replace the file.
- **Deployment**: a Dockerfile at the root, deployed by Qovery from the public GitHub repository.
- **Shared code** (final after issue 01, then read-only for the other issues):
  - `src/levers.ts`: the 14 levers, the `LeverStatus` type, `priorityActions()`;
  - the check-up state: a React context with the member, the statuses and the raw results, saved in `localStorage`.
- **Reused from Pulsar** (`C:/Users/nassi/Desktop/Projets/Health-Monitoring-Software`, github.com/4woken/Health-Monitoring-Software), copied with a credit comment:

| What | Where in Pulsar | Verdict of the audit |
|---|---|---|
| adaptive digits-in-noise logic | `src/selftests/hearing/din.ts`, tests in `src/selftests/logic.test.ts:95-131` | reuse as is |
| letter geometry (letterMm, logMARof, chartLines, snellen) | `src/selftests/vision/acuity.ts` | reuse as is |
| bank-card screen calibration | `src/selftests/vision/screen.ts` | reuse as is |
| tumbling E drawing | `src/selftests/vision/parts.tsx:58-97` | reuse, switched to black on white |
| sparkline | `src/ui/index.tsx:232-297` | reuse (needs `motion`) |
| camera breathing rate (chest optical flow after Wang and den Brinker 2022, rate window, spectral peak) | `src/camera/respiration/opticalFlow.ts`, `breathRate.ts`, `breathingSession.ts`, `src/camera/pulse/rppg.ts` (detrend, FFT, spectral peak), tests in `src/camera/respiration/respiration.test.ts` | reuse as is in `src/screens/prevention/breathing/`; the face tracker loads from the CDN, the hints and the screen are Lucide's |
| camera pulse (POS, Wang et al. 2017; skin of the forehead and cheeks) | `src/camera/pulse/rppg.ts`, `skinRegions.ts`, `pulseSession.ts`, tests in `rppg.test.ts`, `skinRegions.test.ts` | reuse in `src/screens/prevention/pulse/`; one session per reading on the visible video; demo accounts fall back to a reading drawn between 88 and 96 after 10 seconds without a pulse (docs/DEMO.md) |
| 3D human models | `public/human/` | rebuilt without the skin by `scripts/build-avatar.mjs` (see `public/avatar/SOURCES.md`) |

  Not reused: the hearing audio (browser speech synthesis, not mixable), the iris distance measurement (fragile), the results storage (tied to Pulsar's missions).

## You and people your age

After a measure, a dumbbell chart (`src/ui/AgeComparison.tsx`) puts the member's result next to the typical result for their age group and for 70 to 79. The member's own result is never projected, except the ears, which age along the ISO 7029 curves. Norms and sources in `docs/FACTS.md`, sections 7 and 16:

| Measure | Source | Shown |
|---|---|---|
| Ears' age (beep test) | ISO 7029 (2000 edition) | yes |
| Steps a day | UK Biobank wrist medians | yes |
| Five chair rises | Warden 2022, by sex | yes |
| Distance acuity | Peñaloza 2025, healthy eyes, read on our chart's 10/10 ceiling | yes |
| Timed Up and Go | no single source for 50–59 and 70 | no |
| Sleep | the wearable source stops at 67 | no |

The age is the one typed before the beep test, else the middle of the member's age band. A guest with no age sees no comparison.

## The prevention avatar

The page "What you can change" opens on a 3D avatar: a body without skin (MakeHuman, CC0) with the organs of each check inside it (BodyParts3D and HuBMAP, CC BY 4.0), built from Pulsar's models by `scripts/build-avatar.mjs`. Brain: memory and sleep; inner ear: hearing; eyes: vision; heart: blood pressure; lungs: breathing; pancreas: blood sugar; leg bones: falls. Each organ takes the colour of its check (to do, done, a step to take) and opens it.

The game follows Alan's Play challenge: experience points for each check done, the same whatever the result; a monthly check-in streak that restarts without blame; and a daily quest from the member's own steps and sleep (Thryve): a rest quest after a night of 6 hours or less, a quest when walking slips over weeks, otherwise a small step above the usual. Rewards: achievements give Alan Play points, the points Alan Play already gives to spend in the Alan Shop (docs/ALAN.md); the point amounts are ours, a proposal for the integration. One next reward is shown at a time, always one the member can move today. Real benefits of the cover (class A glasses and class I hearing aids at €0, partner optician discounts) appear once the matching check is done, never as something earned.

The demo members read Thryve's hackathon data profiles live (`GET /api/thryve-profile/:memberId`, QA environment), with the summary file as a fallback.

## Out of scope

- Memory or cognitive tests.
- Caregiver mode.
- The live Thryve API (the code is ready for it).
- Real accounts on a server. The demo sign-in keeps accounts in the browser.
- Calibrated audiometry, a separate test for each ear.
- The pitch, for now.

## Still to check on site

- Whether Alan's contracts are "responsables", and whether our thresholds are acceptable: ask an Alan doctor (issue 12).
- Open-Meteo's free tier is for non-commercial use: fine for the demo. A real Alan feature needs a paid plan, or the CAMS data directly.

## Issues

One file per ticket in `issues/`. Issue 01 blocks all the others. After it, issues 02 to 10 can run in parallel, each agent in its own worktree, merged into `main`.

| # | Issue | For |
|---|---|---|
| 01 | [Skeleton: app, server, shared lever model, Dockerfile](issues/01-skeleton.md) | agent |
| 02 | [Qovery deployment and AI gateway key](issues/02-qovery-and-bedrock.md) | human |
| 03 | [Watch data: summary file, watch screen, hidden member picker](issues/03-watch-data.md) | agent |
| 04 | [Hearing test](issues/04-hearing-test.md) | agent |
| 05 | [Hearing simulator](issues/05-hearing-simulator.md) | agent |
| 06 | [Vision test and cataract simulator](issues/06-vision.md) | agent |
| 07 | [Questionnaire for the other levers](issues/07-questionnaire.md) | agent |
| 08 | [Air pollution lever](issues/08-air-pollution.md) | agent |
| 09 | [Result screen: the 14-lever circle](issues/09-result-circle.md) | agent |
| 10 | [Care pathway written by Claude on Bedrock](issues/10-pathway-claude.md) | agent |
| 11 | [English copy, sources and disclaimers](issues/11-copy-and-sources.md) | agent |
| 12 | [Check with an Alan doctor](issues/12-alan-doctor-check.md) | human |
| 13 | [Pitch, backup video, submission](issues/13-pitch.md) | human |
