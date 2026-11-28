// The vision lever's rule. Provisional, like every threshold of the check-up: to review with an
// Alan doctor (issue 12).

import type { LeverStatus } from '../../levers'

/**
 * Orange when the acuity is worse than 5/10, that is a logMAR above 0.3: the WHO's threshold for
 * distance vision impairment, a presenting acuity below 6/12 in the better eye (WHO, World report
 * on vision, 2019; docs/FACTS.md, section 8a).
 */
export const ORANGE_ABOVE_LOGMAR = 0.3

/** The `vision` lever: orange worse than 5/10, green otherwise, unknown without a result. */
export function visionStatus(logMAR: number | null | undefined): LeverStatus {
  if (logMAR == null || !Number.isFinite(logMAR)) return 'unknown'
  return logMAR > ORANGE_ABOVE_LOGMAR + 1e-9 ? 'orange' : 'green'
}
