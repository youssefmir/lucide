import { voiceVolume } from './din'

/**
 * How a triplet sounds, in seconds: the noise starts 500 ms before the first digit and stops 300 ms
 * after the last, with short gaps between the digits. The fades keep the noise from clicking.
 */
export const TRIPLET_TIMING = { leadS: 0.5, gapS: 0.3, tailS: 0.3, fadeS: 0.03 } as const

export interface TripletPlan {
  /** When each digit starts, seconds after the noise starts. */
  digitStarts: number[]
  /** When the noise stops, seconds after it starts. */
  end: number
}

/** Lays out a triplet from the durations of its three digit recordings, in seconds. */
export function tripletPlan(durations: readonly number[], timing = TRIPLET_TIMING): TripletPlan {
  const digitStarts: number[] = []
  let t = timing.leadS
  durations.forEach((duration, i) => {
    digitStarts.push(t)
    t += duration + (i < durations.length - 1 ? timing.gapS : 0)
  })
  return { digitStarts, end: t + timing.tailS }
}

/** The noise always plays at the voice's 0 dB volume; only the voice moves. */
export const NOISE_GAIN = voiceVolume(0)

/**
 * Gains for a signal-to-noise ratio in dB. The digit and noise files share one RMS level
 * (scripts/audio-digits/build_audio.py), so 20 log10(digits / noise) is the ratio itself.
 */
export const levels = (snr: number) => ({ noise: NOISE_GAIN, digits: voiceVolume(snr) })
