// The next step of the falls check, from what the member did and said: one action, whether it is a
// step to take with a doctor (the avatar's leg bones turn orange), and the Alan page behind it.
// Pure, so it is easy to test. Advice from Assurance Maladie and the CDC's STEADI (sources on the page).

import { HAZARD_GUIDANCE } from './hazards'

export const FALL_ADVICE = 'Tell your GP about the falls and ask for a fall assessment.'
export const BONE_ADVICE = 'Tell your GP about the fracture. Ask whether a bone health assessment is appropriate.'
export const UNFINISHED_ADVICE = 'Tell your GP or a physiotherapist that five chair rises were hard. They can check your strength and balance.'
export const SLOW_ADVICE = 'Share your time with your GP or a physiotherapist, and ask about exercises for strength and balance.'
export const NOTHING_TO_BOOK = 'Nothing to book. Keep your paths clear and stay active.'

export type FallsHistory = 'none' | 'once' | 'repeated'
export type HazardType = keyof typeof HAZARD_GUIDANCE

export interface FallsInput {
  chairSeconds?: number
  chairUnfinished?: boolean
  /** Counted by the camera rather than by taps. */
  chairCamera?: boolean
  /** The typical time of people aged 70 to 79 of the member's sex (Warden 2022), when known. */
  typicalAt70?: number
  tugSeconds?: number
  fallsPastYear?: FallsHistory
  fracture?: boolean
  hazards: HazardType[]
}

export interface FallsStep {
  action: string
  /** A step to take with a doctor. */
  urgent: boolean
  /** The Alan page behind the step: Mo and Alan Clinic, or finding a physiotherapist. */
  service: 'mo' | 'physio' | null
}

export function fallsNextStep(input: FallsInput): FallsStep {
  if (input.fallsPastYear === 'repeated') return { action: FALL_ADVICE, urgent: true, service: 'mo' }
  if (input.fracture) return { action: BONE_ADVICE, urgent: true, service: 'mo' }
  if (input.chairUnfinished) return { action: UNFINISHED_ADVICE, urgent: true, service: 'physio' }
  if (input.chairSeconds !== undefined && input.typicalAt70 !== undefined && input.chairSeconds > input.typicalAt70) {
    return { action: SLOW_ADVICE, urgent: false, service: 'physio' }
  }
  if (input.hazards.length) return { action: HAZARD_GUIDANCE[input.hazards[0]].action, urgent: false, service: null }
  return { action: NOTHING_TO_BOOK, urgent: false, service: null }
}

const FALLS_LINE: Record<FallsHistory, string> = {
  none: 'No fall in the past year',
  once: 'One fall in the past year',
  repeated: 'More than one fall in the past year',
}

/** What the member did and said, one line each, for the summary and the checklist. */
export function fallsDetails(input: FallsInput): string[] {
  const lines: string[] = []
  if (input.chairSeconds !== undefined) {
    lines.push(`Five chair rises: ${input.chairSeconds.toFixed(1)} seconds${input.chairCamera ? ', counted by the camera' : ''}`)
  } else if (input.chairUnfinished) lines.push('Five chair rises: not finished')
  if (input.tugSeconds !== undefined) lines.push(`Timed Up and Go: ${input.tugSeconds.toFixed(1)} seconds`)
  if (input.fallsPastYear) lines.push(FALLS_LINE[input.fallsPastYear])
  if (input.fracture) lines.push('A broken bone after a minor fall or bump')
  for (const type of input.hazards) lines.push(`${HAZARD_GUIDANCE[type].label}: ${HAZARD_GUIDANCE[type].action}`)
  return lines
}
