# 09: Result screen: the 14-lever circle

Status: ready-for-agent
Blocked by: 01
Spec: [../spec.md](../spec.md)

## What to build

- **The circle** (an SVG donut, in `src/screens/result/`):
  - the whole circle stands for all dementia cases;
  - 45.3 % is split into 14 arcs sized by each lever's share (`src/levers.ts`), ordered by share;
  - the remaining 54.7 % is a neutral grey arc labelled "other factors (age, genes, unknown)";
  - each lever arc is coloured by status: green, orange, or grey for unknown;
  - the arcs animate as the levers are filled in.
  The same component, in small, shows on the Welcome screen with every lever grey.
- **Tap an arc**: a panel with the lever's name, its share, its status, what we measured, and the source.
- **Under the circle**: the 3 priority actions (`priorityActions` from `src/levers.ts`) as cards. Issue 10 fills their text; until then, show the coded facts.
- **Copy**: "45 % of the circle is in your hands." Never a personal risk percentage.

## Acceptance

- The statuses from the check-up state colour the arcs.
- The arc geometry has unit tests (the shares add up, the order is right).

## Notes

Load the `dataviz` skill before drawing the circle.

## Comments

**28 November 2026, done**, with issue 10. Merged into main from `issue-09-10-result-pathway` (built in the home repo's worktree). The small grey circle (`MiniLeverCircle`) now sits on the landing page, under "How it works".
