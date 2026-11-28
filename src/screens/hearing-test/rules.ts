import type { LeverStatus } from './adapter'

/**
 * When the `hearing` lever turns orange. Provisional, to review with an Alan doctor (issue 12).
 *
 * Our own rule: orange when the speech reception threshold (SRT) is above -7.5 dB SNR, that is
 * 3 dB worse than the reference SRT of normal-hearing listeners in the French digit triplet test
 * with headphones, -10.5 +/- 0.3 dB SNR (Jansen S, Luts H, Wagener KC, Frachet B, Wouters J,
 * International Journal of Audiology 2010; 49 (5): 378-387; docs/FACTS.md, section 6b).
 * That reference was measured with recorded digits and a calibrated noise, not with our
 * text-to-speech digits and unknown headphones, so it does not transfer as it is (FACTS 6e): the
 * 3 dB margin is a judgement call, not a published cutoff.
 */
export const HEARING_RULE = {
  /** Normal-hearing reference, French digit triplet test with headphones (Jansen 2010), dB SNR. */
  referenceSrt: -10.5,
  /** Our margin above the reference, dB. */
  marginDb: 3,
  /** Orange above this SRT, dB SNR. */
  orangeAbove: -7.5,
} as const

/** The `hearing` lever status for an SRT in dB SNR: green up to -7.5, orange above it. */
export function hearingStatus(srt: number | null | undefined): LeverStatus {
  if (srt == null || !Number.isFinite(srt)) return 'unknown'
  return srt > HEARING_RULE.orangeAbove ? 'orange' : 'green'
}
