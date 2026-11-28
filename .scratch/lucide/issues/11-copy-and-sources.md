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
