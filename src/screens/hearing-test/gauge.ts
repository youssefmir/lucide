import { HEARING_RULE } from './rules'

/**
 * The result gauge, in dB SNR, better on the left. A run cannot score above about +10.5 dB, the
 * loudest the voice gets (din.ts); scores outside the scale sit at its ends.
 */
export const GAUGE = { min: -20, max: 10 } as const

/** Where a ratio sits on the gauge, from 0 (left) to 1 (right). */
export const gaugeFraction = (snr: number) =>
  Math.min(1, Math.max(0, (snr - GAUGE.min) / (GAUGE.max - GAUGE.min)))

/** Where the gauge turns from green to orange. */
export const gaugeThreshold = gaugeFraction(HEARING_RULE.orangeAbove)

/** A ratio for display: one decimal, a true minus sign, "+" above zero. */
export function formatDb(snr: number): string {
  const rounded = Math.round(snr * 10) / 10
  const text = Math.abs(rounded).toFixed(1)
  if (rounded < 0) return `−${text}`
  return rounded > 0 ? `+${text}` : text
}
