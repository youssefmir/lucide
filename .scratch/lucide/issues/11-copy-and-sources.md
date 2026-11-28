# 11: English copy, sources and disclaimers

Status: ready-for-agent
Blocked by: 03, 04, 05, 06, 07, 08, 09, 10
Spec: [../spec.md](../spec.md)

## What to build

- Follow `docs/COPY.md` (voice, headlines, health wording, what Lucide may claim) and run every text through the humanizer skill.

- **A pass over every screen**: consistent, assertive English. The hook on the Welcome screen: "Nearly half of dementia cases are linked to 14 risk factors you can change. Your watch can't hear the biggest one."
- **Checks**: every figure matches `docs/FACTS.md`, and every Alan service matches `docs/ALAN.md`. Fix any drift.
- **A "Sources" sheet**, opened from a footer link: the studies and standards used, with links.
- **Footer lines**:
  - "Lucide is a prevention check-up, not a medical device. Orientation tests, not a diagnosis."
  - "Watch data: synthetic dataset from Thryve."
  - "Your mic and camera stay in your browser."

## Acceptance

- No French is left in the UI, except official terms with their gloss.
- Every figure on screen can be found in `docs/FACTS.md`.

## Comments

**28 November 2026, done.**

- Footer: the three disclaimer lines, and a "Sources" link that opens a sheet listing every study, standard and data set (`src/shell/sources.ts`, all in `docs/FACTS.md`; the PHQ-2 link was added to FACTS section 13).
- Copy pass on every screen and on `server/pathways.ts`, against `docs/COPY.md` and the humanizer skill. Main fixes:
  - hearing loss (7.0 %) shares the top spot with LDL cholesterol (6.9 %), as FACTS section 1 says;
  - the alcohol question uses the figure in FACTS ("more than 21 UK units a week"), since "2 or 3 drinks a day" is not in it;
  - "45 % of the circle is in your hands" became "45 % of dementia cases are linked to 14 factors you can change", closer to FACTS wording and further from personal control;
  - "treat" and other diagnosis verbs removed, French terms glossed, Alan Map "estimates" the reimbursement (ALAN.md), dietitians are in the nutrition space (not Mo), no member id in the UI;
  - the Claude system prompt now carries the same copy rules.
- Open for issue 12 (Alan doctor): the alcohol question wording, and "Alan pays the other €710" (FACTS says the top-up insurance pays it).
