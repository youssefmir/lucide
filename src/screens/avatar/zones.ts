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

export interface Zone {
  id: ZoneId
  label: string
  /** What the member can change, in a few words. */
  action: string
  /** The organs this zone lights up in the 3D body (names from public/avatar/*.json). */
  organs: string[]
  target: ZoneTarget
}

export const ZONES: readonly Zone[] = [
  { id: 'memory', label: 'Memory', action: 'Act on the 14 factors', organs: ['brain'], target: { kind: 'memory' } },
  { id: 'hearing', label: 'Hearing', action: 'Keep hearing conversations', organs: [], target: { kind: 'screen', id: 'hearing-test' } },
  { id: 'vision', label: 'Vision', action: 'Keep seeing clearly', organs: ['right eyeball', 'left eyeball'], target: { kind: 'screen', id: 'vision' } },
  { id: 'heart', label: 'Blood pressure', action: 'Know your numbers', organs: ['heart'], target: { kind: 'screen', id: 'prevention', fragment: 'heart' } },
  { id: 'breathing', label: 'Breathing', action: 'Note what lasts', organs: ['right lung', 'left lung'], target: { kind: 'screen', id: 'prevention', fragment: 'breathing' } },
  { id: 'bloodSugar', label: 'Blood sugar', action: 'See what you can change', organs: ['pancreas'], target: { kind: 'screen', id: 'prevention', fragment: 'diabetes' } },
  { id: 'sleep', label: 'Sleep', action: 'Keep a sleep diary', organs: [], target: { kind: 'screen', id: 'prevention', fragment: 'sleep' } },
  { id: 'falls', label: 'Falls', action: 'Clear the path', organs: ['leg bones'], target: { kind: 'screen', id: 'fall-prevention' } },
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
      const known = LEVER_IDS.filter((lever) => statuses[lever] !== 'unknown')
      if (known.length === 0) return 'todo'
      return known.some((lever) => statuses[lever] === 'orange') ? 'act' : 'done'
    }
    case 'heart':
      return fromNote(notes?.pressure)
    case 'bloodSugar':
      return fromNote(notes?.diabetes)
    case 'breathing':
      return fromNote(notes?.breathing)
    case 'sleep': {
      const states = [fromNote(notes?.sleep), fromNote(notes?.sleepBreathing)]
      return states.includes('act') ? 'act' : states.includes('done') ? 'done' : 'todo'
    }
    case 'falls':
      return fromNote(notes?.falls)
  }
}

export function zoneStates(input: ZoneInput): Record<ZoneId, ZoneState> {
  return Object.fromEntries(ZONES.map((zone) => [zone.id, zoneState(zone.id, input)])) as Record<ZoneId, ZoneState>
}
