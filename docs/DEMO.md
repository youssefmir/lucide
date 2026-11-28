# What the demo simulates

Lucide runs on real methods, but a live pitch can't wait for stage lighting or a missing watch. This page lists everything the demo accounts show that is not measured live, so the jury knows what is real. The screens themselves don't label it.

## The demo accounts

**Marc Dubois** and **Claire Moreau** (*Try it with a demo member* on the sign-in screen) are made-up people. Their watch history is a synthetic dataset provided by Thryve (see [FACTS.md](FACTS.md), section 10), read live from Thryve's QA environment when the keys are set, otherwise from two made-up profiles shipped in the Docker image. Their check-up starts empty: every test they take is measured live, except the pulse when the camera can't read it (below).

## The resting pulse

The heart check reads the pulse from the camera with the POS method (Wang et al. 2017, [FACTS.md](FACTS.md), section 19), code from Pulsar in `src/screens/prevention/pulse/`.

- **For a demo account**, if the camera is running but finds no pulse within **10 seconds**, the screen switches to a **simulated reading around a value drawn between 88 and 96 beats a minute** (a new one each time), with a small natural variation and a pulse-shaped wave, then saves that value. The camera stays on, so the screen looks the same as a real reading. The code is `src/screens/prevention/pulse/demoPulse.ts`.
- **For a real member or a guest, nothing is ever simulated.** Without a clear pulse, the camera keeps trying and no number is shown.

These values sit inside the usual resting range (60 to 100).

## Everything else is live

- The breathing rate (camera, Wang and den Brinker 2022) has no simulation: without a clear rhythm, the member counts their breaths.
- The chair test, the hearing tests, the vision test and the questionnaires measure what the person does.
- The hallway photo is checked in the browser (OWL-ViT and SlimSAM), and by Claude when the member asks.
- `?demo` in the address shows a switch on the prevention page that replays the member's last night as a short one (5 h 35), to show the rest-day quest. It is labelled *Demo* on screen.
