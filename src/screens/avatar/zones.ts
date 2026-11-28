// The avatar's zones: one per check, tied to the organs it lights up and to the page it opens.
// A zone's state comes from the check-up only: never from a score Lucide makes up.

import { LEVER_IDS, type LeverStatuses } from '../../levers'
import type { ScreenId } from '../../navigation'
import type { CheckupResults } from '../../state/checkup'
import type { PreventionNotes } from '../../state/preventionNotes'

export type ZoneId = 'memory' | 'hearing' | 'vision' | 'heart' | 'breathing' | 'bloodSugar' | 'sleep' | 'falls'

/** todo: not done yet. done: done, nothing to act on. act: done, with a step to take. */
export type ZoneState = 'todo' | 'done' | 'act'

export type ZoneTarget = { kind: 'memory' } | { kind: 'screen'; id: ScreenId; fragment?: string }

export type ZoneIcon = 'brain' | 'ear' | 'eye' | 'heart' | 'lungs' | 'drop' | 'moon' | 'steps'

export interface Zone {
  id: ZoneId
  label: string
  /** One word, for the badges. */
  short: string
  /** The zone's own hue, from the palette of the health-check illustrations. Never carries text. */
  color: string
  icon: ZoneIcon
  /** What the member can change, in a few words. */
  action: string
  /** The organs this zone lights up in the 3D body (names from public/avatar/*.json). */
  organs: string[]
  target: ZoneTarget
}

export const ZONES: readonly Zone[] = [
  { id: 'memory', short: 'Memory', label: 'Memory', color: '#7b5be6', icon: 'brain', action: 'Act on the 14 factors', organs: ['brain'], target: { kind: 'memory' } },
  { id: 'hearing', short: 'Hearing', label: 'Hearing', color: '#2f9fd6', icon: 'ear', action: 'Keep hearing conversations', organs: [], target: { kind: 'screen', id: 'hearing-test' } },
  { id: 'vision', short: 'Vision', label: 'Vision', color: '#e0a400', icon: 'eye', action: 'Keep seeing clearly', organs: ['right eyeball', 'left eyeball'], target: { kind: 'screen', id: 'vision' } },
  { id: 'heart', short: 'Heart', label: 'Heart', color: '#e04e63', icon: 'heart', action: 'Know your numbers', organs: ['heart'], target: { kind: 'screen', id: 'prevention', fragment: 'heart' } },
  { id: 'breathing', short: 'Breathing', label: 'Breathing', color: '#1fa38f', icon: 'lungs', action: 'Note what lasts', organs: ['right lung', 'left lung'], target: { kind: 'screen', id: 'prevention', fragment: 'breathing' } },
  { id: 'bloodSugar', short: 'Blood sugar', label: 'Blood sugar', color: '#f07c2b', icon: 'drop', action: 'See what you can change', organs: ['pancreas'], target: { kind: 'screen', id: 'prevention', fragment: 'diabetes' } },
  { id: 'sleep', short: 'Sleep', label: 'Sleep', color: '#4a68d9', icon: 'moon', action: 'Keep a sleep diary', organs: [], target: { kind: 'screen', id: 'prevention', fragment: 'sleep' } },
  { id: 'falls', short: 'Falls', label: 'Falls', color: '#43a047', icon: 'steps', action: 'Clear the path', organs: ['leg bones'], target: { kind: 'screen', id: 'fall-prevention' } },
]

export interface ZoneInput {
  statuses: LeverStatuses
  results: CheckupResults
  preventionNotes?: PreventionNotes
}

function fromNote(note: { urgent?: true } | undefined): ZoneState {
  if (!note) return 'todo'
  return note.urgent ? 'act' : 'done'
}

function fromLever(measured: boolean, status: string): ZoneState {
  if (!measured) return 'todo'
  return status === 'orange' ? 'act' : 'done'
}

export function zoneState(id: ZoneId, { statuses, results, preventionNotes: notes }: ZoneInput): ZoneState {
  switch (id) {
    case 'hearing':
      return fromLever(results.hearingSrt !== undefined, statuses.hearing)
    case 'vision':
      return fromLever(results.visionLogMar !== undefined, statuses.vision)
    case 'memory': {
      // The factors without an organ of their own: hearing and vision light the ear and the eyes.
      const known = LEVER_IDS.filter((lever) => lever !== 'hearing' && lever !== 'vision' && statuses[lever] !== 'unknown')
      if (known.length === 0) return 'todo'
      return known.some((lever) => statuses[lever] === 'orange') ? 'act' : 'done'
    }
    case 'heart': {
      const note = fromNote(notes?.pressure)
      return note === 'todo' && results.restingPulse !== undefined ? 'done' : note
    }
    case 'bloodSugar':
      // FINDRISC: from "Moderate" (12 points) up, the step is to see a GP (docs/FACTS.md, section 15).
      if (results.findriscScore !== undefined) return results.findriscScore >= 12 ? 'act' : 'done'
      return fromNote(notes?.diabetes)
    case 'breathing': {
      const note = fromNote(notes?.breathing)
      return note === 'todo' && results.breathsPerMinute !== undefined ? 'done' : note
    }
    case 'sleep': {
      const states = [fromNote(notes?.sleep), fromNote(notes?.sleepBreathing)]
      return states.includes('act') ? 'act' : states.includes('done') ? 'done' : 'todo'
    }
    case 'falls': {
      // The falls check keeps its answers in the results; a saved note can still ask for a step.
      const note = fromNote(notes?.falls)
      if (results.fallsPastYear === 'repeated' || results.lowImpactFracture || results.chairRiseUnfinished) return 'act'
      const did = results.chairRiseSeconds !== undefined || results.fallsPastYear !== undefined
      return note === 'act' ? 'act' : did ? 'done' : note
    }
  }
}

export function zoneStates(input: ZoneInput): Record<ZoneId, ZoneState> {
  return Object.fromEntries(ZONES.map((zone) => [zone.id, zoneState(zone.id, input)])) as Record<ZoneId, ZoneState>
}

export const zoneById = (id: ZoneId): Zone => ZONES.find((zone) => zone.id === id)!
