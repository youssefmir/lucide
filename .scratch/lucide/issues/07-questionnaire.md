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
