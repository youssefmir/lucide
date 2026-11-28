# 05: Hearing simulator

Status: ready-for-agent
Blocked by: 01
Spec: [../spec.md](../spec.md)

The wow moment: the judge, wearing headphones, hears a dinner as the member would hear it at 70, then with hearing aids.

## What to build

- **Sources**:
  - a recorded restaurant conversation in English: two voices generated with text-to-speech, mixed over restaurant babble, in `public/audio/`. Commit the script that builds it;
  - a "Live mic" button: `getUserMedia` with echo cancellation, noise suppression and auto gain turned off, routed to the headphones. Ask for wired headphones before turning it on, to avoid feedback.
- **The simulated loss**: the median age-related threshold shift of ISO 7029:2000, ΔH = α × (age − 18)², with α by frequency and sex (`docs/FACTS.md`, section 7).
  - The member already hears like someone their age, so apply only the difference: ΔH(target age) − ΔH(current age). Take the middle of the age band as the current age (55 for 50 to 59).
  - Apply it as a bank of filters (low shelf, peaking, high shelf) from 125 to 8,000 Hz.
  - A slider goes from the current age to 70, where the standard stops. Default demo position: 70.
- **"With hearing aids"**: a toggle that gives back most of the loss (amplifying the high frequencies), labelled "Hearing aids give back much of it".
- **Visual**: an audiogram-style curve that follows the slider.
- **Copy**: "Wearing hearing aids is associated with 19 % lower risk of long-term cognitive decline (Yeo, JAMA Neurology 2023)." Then the step to take: an ENT check, and class I hearing aids at €0 with Alan (100 % Santé).

## Acceptance

- The slider clearly muffles the clip, and the toggle brings it back.
- Live mic mode works with wired headphones in Chrome.
- The filter gains have a unit test against the ISO formula.

## Comments

**28 November 2026, done.** Merged into main from `issue-05-hearing-simulator`; tests and build pass. `uv run scripts/audio-restaurant/build_restaurant.py` rebuilds the clip: two edge-tts voices (Ava, Andrew) over babble made of 12 more voices, synthetic cutlery and reverb.

- Filter bank: a low shelf at 125 Hz, peaking filters from 250 Hz to 8 kHz, a high shelf at 3 kHz; gains fitted by least squares. In Chrome it matches the ISO targets within 0.35 dB.
- "With hearing aids" gives back 80 % of the simulated loss: a demo choice; the screen only says "Hearing aids give back much of it".
- **Still to do before the demo**: listen to the clip, and try the live mic with wired headphones.
