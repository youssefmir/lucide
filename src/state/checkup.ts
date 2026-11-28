// The check-up state, without React: its shape, its defaults and its storage.
// Shared module: final after issue 01, read-only for the other issues.

import { initialStatuses, isLeverId, type LeverId, type LeverStatus, type LeverStatuses } from '../levers'

import { loadPreventionNotes, type PreventionNote, type PreventionNotes, type PreventionTopic } from './preventionNotes'

export const DEFAULT_MEMBER_ID = 'U0211'

/** A questionnaire answer: a one-tap choice, or a number (PHQ-2 item score, height, weight). */
export type Answer = 'yes' | 'no' | 'unknown' | number

/** The raw measurements behind the lever statuses. Only scores and answers: no audio, no video. */
export interface CheckupResults {
  /** Mean daily steps over the member's last 90 days of watch data. */
  dailySteps?: number
  /** Hearing threshold (speech reception threshold), in dB SNR. Lower is better. */
  hearingSrt?: number
  /** Visual acuity in logMAR. Lower is better; 0.3 is 5/10. */
  visionLogMar?: number
  /** Questionnaire answers, keyed by question id (e.g. "ldl", "phq2_down", "height_cm"). */
  answers: Record<string, Answer>
  /** Mean PM2.5 over the past months where the member lives, in µg/m³. */
  pm25Mean?: number
  /** Today's PM2.5, in µg/m³. */
  pm25Today?: number
  /** Where the air quality comes from (a city name, "your location", or the Paris fallback). */
  pm25Place?: string
  /** Beep test of the hearing simulator: the level, in dBFS, at which each tone faded out, by frequency in Hz. */
  toneThresholds?: Record<string, number>
  /** The age whose median ISO 7029 curve best matches the beep test. */
  hearingAge?: number
  /** The age the member gave before the beep test. */
  toneAge?: number
  /** FINDRISC points of the in-app type 2 diabetes check (Assurance Maladie's 8 items). */
  findriscScore?: number
  /** Five chair rises with arms crossed, in seconds, from the falls check. */
  chairRiseSeconds?: number
  /** The member started the chair rises and could not do five. */
  chairRiseUnfinished?: boolean
  /** The chair rises were counted by the camera. */
  chairRiseCamera?: boolean
  /** Timed Up and Go, in seconds, from the falls check. */
  tugSeconds?: number
  /** Falls in the past year, from the falls check. */
  fallsPastYear?: 'none' | 'once' | 'repeated'
  /** A broken bone after a minor fall or bump, from the falls check. */
  lowImpactFracture?: boolean
  /** Breaths a minute at rest, from the breathing check. */
  breathsPerMinute?: number
  /** How the breathing rate was taken: the camera, or the member counting for 30 seconds. */
  breathingMethod?: 'camera' | 'count'
  /** Resting pulse in beats a minute, from the heart check's camera reading. */
  restingPulse?: number
}

export interface CheckupState {
  memberId: string
  statuses: LeverStatuses
  results: CheckupResults
  preventionNotes?: PreventionNotes
}

export function initialCheckup(memberId = DEFAULT_MEMBER_ID): CheckupState {
  return { memberId, statuses: initialStatuses(), results: { answers: {} } }
}

export const STORAGE_KEY = 'lucide.checkup.v1'

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>

function browserStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

const STATUSES: readonly LeverStatus[] = ['green', 'orange', 'unknown']

/** Reads the saved state, keeping only what is valid. Never throws. */
export function loadCheckup(storage: Storage | undefined = browserStorage()): CheckupState {
  const fresh = initialCheckup()
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw) return fresh
    const saved = JSON.parse(raw) as Partial<CheckupState>
    const statuses = { ...fresh.statuses }
    for (const [id, status] of Object.entries(saved.statuses ?? {})) {
      if (isLeverId(id) && STATUSES.includes(status as LeverStatus)) statuses[id] = status as LeverStatus
    }
    const preventionNotes = loadPreventionNotes(saved.preventionNotes)
    return {
      memberId: typeof saved.memberId === 'string' && saved.memberId ? saved.memberId : fresh.memberId,
      statuses,
      results: { ...saved.results, answers: { ...saved.results?.answers } },
      ...(preventionNotes && { preventionNotes }),
    }
  } catch {
    return fresh
  }
}

export function saveCheckup(state: CheckupState, storage: Storage | undefined = browserStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Private mode or full storage: the check-up still works, it just isn't kept.
  }
}

export function clearCheckup(storage: Storage | undefined = browserStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to do.
  }
}

// Pure updates, used by the React context and easy to test.

export function withStatus(state: CheckupState, id: LeverId, status: LeverStatus): CheckupState {
  return { ...state, statuses: { ...state.statuses, [id]: status } }
}

export function withStatuses(state: CheckupState, statuses: Partial<LeverStatuses>): CheckupState {
  return { ...state, statuses: { ...state.statuses, ...statuses } }
}

export function withResults(state: CheckupState, results: Partial<Omit<CheckupResults, 'answers'>>): CheckupState {
  return { ...state, results: { ...state.results, ...results } }
}

export function withAnswers(state: CheckupState, answers: Record<string, Answer>): CheckupState {
  return { ...state, results: { ...state.results, answers: { ...state.results.answers, ...answers } } }
}

export function withPreventionNote(
  state: CheckupState, topic: PreventionTopic, note: PreventionNote | null, savedAt: number,
): CheckupState {
  const preventionNotes = { ...state.preventionNotes }
  if (note) preventionNotes[topic] = { ...note, savedAt }
  else delete preventionNotes[topic]
  return { ...state, preventionNotes }
}

/** Switching member starts a new check-up: the levers belong to the previous member. */
export function withMember(state: CheckupState, memberId: string): CheckupState {
  return state.memberId === memberId ? state : initialCheckup(memberId)
}
