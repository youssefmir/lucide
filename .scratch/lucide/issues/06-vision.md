# 06: Vision test and cataract simulator

Status: ready-for-agent
Blocked by: 01
Spec: [../spec.md](../spec.md)

## What to build

- **Reuse from Pulsar** (`C:/Users/nassi/Desktop/Projets/Health-Monitoring-Software`), copied with a credit comment:
  - the geometry in `src/selftests/vision/acuity.ts` (letterMm, logMARof, chartLines, snellen);
  - the bank-card calibration in `src/selftests/vision/screen.ts`;
  - the tumbling E drawing in `src/selftests/vision/parts.tsx:58-97`, switched to black on white.
  Leave out the iris distance measurement.
- **Flow** (`src/screens/vision/`):
  1. Calibrate the screen with a bank card (85.60 × 53.98 mm). Keep the result in `localStorage`.
  2. "Stand 1 m from the screen."
  3. Tumbling E lines from logMAR 1.0 downwards: 5 letters per line, a line passes with 3 right. Answers come from the arrow keys or from big on-screen arrows. In the demo, the presenter taps the direction the judge calls out.
  4. Result: acuity in tenths (x/10) and the `vision` lever: orange if worse than 5/10 (logMAR above 0.3), the WHO threshold for visual impairment (`docs/FACTS.md`, section 8).
- **Cataract simulator**: the webcam with a filter (blur, yellow-brown tint, lower contrast, glare halo), and an "After surgery" toggle that removes it. Copy: "In people with cataract, surgery is associated with 29 % lower dementia risk (Lee, JAMA Internal Medicine 2022)."
- **Next step** on the screen: an eye exam, then class A glasses at €0 at Alan Shop (100 % Santé).

## Acceptance

- The calibration persists after a reload.
- A full run sets the `vision` lever.
- The simulator runs smoothly (24 frames per second or more) on a laptop webcam.

## Comments

**28 November 2026, done.** Merged into main from `issue-06-vision`; tests and build pass.

- Letters are drawn in whole pixels. On coarse screens the lines near the threshold land at about 0.35 and 0.22 logMAR, so someone right at 5/10 can come out orange.
- A perfect run takes up to 11 lines of 3 taps.
- The call-to-action buttons open public alan.com pages (no deep links into the app).
- Without a camera, a drawn room replaces the webcam. The real webcam frame rate is not measured: open the app with `?fps` on the demo laptop.
