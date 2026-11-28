// Digits-in-noise hearing test (Smits, Kapteyn and Houtgast, "Development and validation of an
// automatic speech-in-noise screening test by telephone", International Journal of Audiology 2004;
// 43 (1): 15-28; docs/FACTS.md section 6a): three spoken digits in a steady noise, 24 times. The
// noise stays put and the voice gets quieter after each right answer and louder after each wrong
// one, in 2 dB steps. The score is the speech reception threshold: the mean signal-to-noise ratio of
// the last 21 presentations, the 25th being the one the last answer leads to. Because it compares
// the voice with the noise, it does not need calibrated headphones.
//
// Copied from Pulsar (Health-Monitoring-Software, src/selftests/hearing/din.ts), with one change:
// `dinDone` and `srt` take the number of triplets, for the 8-triplet demo mode. The procedure
// details (24 triplets, 2 dB steps, mean of presentations 5 to 25) are the usual description;
// docs/FACTS.md section 6d still lists them as not verified against a primary source.

export const DIN = { trials: 24, startSnr: 0, stepDb: 2, scoredFrom: 5 } as const
/** The hidden short version for the live demo. */
export const DIN_DEMO_TRIALS = 8
const REFERENCE_VOLUME = 0.3
const MAX_SNR = 20 * Math.log10(1 / REFERENCE_VOLUME)
/** One-syllable digits only: "seven" and "zero" have two. */
export const DIGITS = [1, 2, 3, 4, 5, 6, 8, 9] as const

/** Three different digits. */
export function triplet(random = Math.random): number[] {
  const pool: number[] = [...DIGITS]
  const out: number[] = []
  while (out.length < 3) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0])
  return out
}

export interface DinState {
  /** Signal-to-noise ratio of each presentation, dB. */
  snrs: number[]
  correct: boolean[]
}

export const startDin = (): DinState => ({ snrs: [DIN.startSnr], correct: [] })

/** Records the answer to the current triplet and sets the next ratio. */
export function answer(state: DinState, right: boolean): DinState {
  const current = state.snrs[state.snrs.length - 1]
  const correct = [...state.correct, right]
  return { snrs: [...state.snrs, Math.min(MAX_SNR, current + (right ? -DIN.stepDb : DIN.stepDb))], correct }
}

export const dinDone = (state: DinState, trials: number = DIN.trials) => state.correct.length >= trials

/**
 * Speech reception threshold, dB: the mean ratio of presentations 5 to `trials` and of the next one
 * the last answer leads to (presentations 5 to 25 for the full test). Lower is better.
 */
export function srt(state: DinState, trials: number = DIN.trials): number {
  const scored = state.snrs.slice(DIN.scoredFrom - 1, trials + 1)
  return Number((scored.reduce((s, v) => s + v, 0) / scored.length).toFixed(1))
}

/**
 * Loudness of the voice for a ratio, 0 to 1, against a fixed noise. At 0 dB the voice is at
 * `reference`; it can rise 10 dB above that before reaching full volume.
 */
export const voiceVolume = (snr: number, reference = REFERENCE_VOLUME) =>
  Math.min(1, Math.max(0, reference * 10 ** (snr / 20)))
