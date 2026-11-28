# 07: Questionnaire for the other levers

Status: ready-for-agent
Blocked by: 01
Spec: [../spec.md](../spec.md)

## What to build

One card per lever, answered in one tap (Yes, No, I don't know), friendly English, under a minute in total. Each card shows the lever's share ("4.6 % of dementia cases are linked to social isolation") and one line on why it matters.

| Lever | Question | Orange when |
|---|---|---|
| `ldl` | Has a doctor told you your cholesterol is high? | yes |
| `isolation` | Do you see or talk to friends or family less than once a week? | yes |
| `education` | Did you stop studying before the end of secondary school? | yes |
| `depression` | PHQ-2: two questions on the last 2 weeks (feeling down, losing interest), scored 0 to 3 each | score of 3 or more |
| `tbi` | Have you ever had a head injury that knocked you out? | yes |
| `smoking` | Do you smoke? | yes |
| `diabetes` | Do you have diabetes? | yes |
| `hypertension` | Has a doctor told you your blood pressure is high? | yes |
| `obesity` | Your height and weight | BMI of 30 or more |
| `alcohol` | Do you drink more than 2 to 3 drinks a day on average? (more than 21 UK units a week) | yes |

- "I don't know" gives `unknown`. For `ldl`, `hypertension` and `diabetes`, unknown becomes a "get it checked" action (a blood test or a blood-pressure check).
- The mapping lives in `src/screens/questionnaire/rules.ts`, with unit tests.
- The air pollution lever is a separate issue (08), shown on the same screen if both are ready.

## Acceptance

- All 10 cards set their levers.
- The whole questionnaire takes under a minute.

## Comments

**28 November 2026, done**, with issue 08. Merged into main from `issue-07-08-questionnaire-pollution`; tests and build pass.

- Answers in `results.answers`: the lever id for the one-tap questions (`yes`, `no`, `unknown`); `phq2_interest`, `phq2_down`, `height_cm`, `weight_kg`; `phq2_skip` and `body_skip` for "I'd rather not say".
- `checksToDo(statuses)` and `CHECK_WHEN_UNKNOWN` in `rules.ts` turn an unknown LDL, diabetes or blood pressure into a blood test or a blood-pressure check, for issues 09 and 10.
- Each card that turns orange names who to see, and Alan Clinic or Mo (COPY.md asks for a fix with every risk). Obesity points to a dietitian through Mo; Alan's nutrition space is now in ALAN.md.
- A high PHQ-2 points to a psychologist through Alan Clinic. Whether to add a crisis line is a question for issue 12.
