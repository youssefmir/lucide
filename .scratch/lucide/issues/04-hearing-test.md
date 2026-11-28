# 04: Hearing test

Status: ready-for-agent
Blocked by: 01
Spec: [../spec.md](../spec.md)

A digits-in-noise test with headphones, about 2 minutes. Hearing loss is the biggest of the 14 levers (7.0 %), and no watch can measure it: this screen is the heart of the demo.

## What to build

- **Digits**: the English digits 1, 2, 3, 4, 5, 6, 8 and 9 (0 and 7 are left out as two-syllable words, as in Pulsar).
  - Generate them once with a neural text-to-speech voice (edge-tts, for example, with an en-US or en-GB neural voice) into `public/audio/digits/`.
  - Trim the silence and normalise the loudness (RMS) with a script in `scripts/`. Commit the files and the script.
- **Noise**: speech-shaped noise built from the long-term spectrum of the digit recordings, saved as `public/audio/noise.wav`. White noise filtered in the browser is acceptable if it is much faster.
- **Logic**: copy `src/selftests/hearing/din.ts` from Pulsar with its tests (`src/selftests/logic.test.ts:95-131`):
  - 24 triplets, 2 dB steps;
  - a triplet counts as right only if all three digits are right;
  - SRT = mean of presentations 5 to 25.
  Credit Smits et al. 2004 and Pulsar in a comment.
- **Audio**: a single AudioContext. The noise loops at a fixed level. A triplet is three digit buffers with short gaps, with a gain set by the current SNR. The noise starts 500 ms before the first digit and stops 300 ms after the last.
- **Screen** (`src/screens/hearing-test/`):
  - a headphones check, then a comfortable-volume step;
  - a keypad for the three digits, with a way to correct them before submitting;
  - progress, then the result: the SRT on a simple gauge and the `hearing` lever status.
- **Rule** in `src/screens/hearing-test/rules.ts`: orange if the SRT is above −7.5 dB SNR. This is our own provisional rule: 3 dB worse than the French reference for normal hearing, −10.5 dB SNR (Jansen 2010, `docs/FACTS.md` section 6b).
- **Demo mode**: a hidden short version with 8 triplets.

## Copy

Assertive and accurate: "Built on the digits-in-noise test behind WHO's hearWHO app." No disclaimer line (user's decision, 28 November).

## Acceptance

- A full run works with headphones in Chrome on a desktop, and sets the `hearing` lever.
- The adaptive logic has unit tests.

## Comments

**28 November 2026, done.** Merged into main from `issue-04-hearing-test`; tests and build pass. `uv run --no-project scripts/audio-digits/build_audio.py` rebuilds the audio (edge-tts voice en-US-JennyNeural; the noise is shaped on the digits' average spectrum).

- Demo mode: `?demo` in the URL, or a long press on the step label (8 triplets).
- Checked in the browser: timing, levels, keypad and corrections, pause when the tab is hidden. A full run takes about 2 minutes; runs scored −9.0 dB (green), and +2.4 dB (orange) in demo mode.
- **Still to do before the demo**: listen to the voice and noise levels with real headphones in desktop Chrome. Nobody has heard them yet.
- "Find an ENT on Alan Map" is a mock-up. The demo flag isn't saved with the result.
