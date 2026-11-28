import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MEMBER_ID,
  STORAGE_KEY,
  initialCheckup,
  loadCheckup,
  saveCheckup,
  withAnswers,
  withMember,
  withPreventionNote,
  withResults,
  withStatus,
} from './checkup'

function memoryStorage(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed))
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

describe('check-up storage', () => {
  it('starts with U0211 and every lever unknown', () => {
    const state = loadCheckup(memoryStorage())
    expect(state.memberId).toBe(DEFAULT_MEMBER_ID)
    expect(Object.values(state.statuses).every((s) => s === 'unknown')).toBe(true)
  })

  it('round-trips a saved state', () => {
    const storage = memoryStorage()
    let state = withStatus(initialCheckup('U0875'), 'hearing', 'orange')
    state = withResults(state, { hearingSrt: -6.2 })
    state = withAnswers(state, { smoking: 'no', height_cm: 178 })
    saveCheckup(state, storage)
    expect(loadCheckup(storage)).toEqual(state)
  })

  it('keeps saved summary entries through reload and removes them independently', () => {
    const storage = memoryStorage()
    const breathing = { action: 'Ask a GP.', details: ['One symptom'] }
    const guest = withPreventionNote(initialCheckup('guest'), 'breathing', breathing, 12)
    const both = withPreventionNote(guest, 'falls', { action: 'Move the mat.', details: [] }, 24)
    saveCheckup(both, storage)
    const loaded = loadCheckup(storage)
    expect(loaded).toEqual(both)
    expect(withPreventionNote(loaded, 'falls', null, 36)).toEqual(guest)
    expect(withMember(loaded, 'U0875').preventionNotes).toBeUndefined()
  })

  it('ignores corrupt or invalid data', () => {
    expect(loadCheckup(memoryStorage({ [STORAGE_KEY]: '{not json' }))).toEqual(initialCheckup())
    const odd = loadCheckup(
      memoryStorage({ [STORAGE_KEY]: JSON.stringify({ statuses: { hearing: 'red', nope: 'green', vision: 'green' } }) }),
    )
    expect(odd.statuses.hearing).toBe('unknown')
    expect(odd.statuses.vision).toBe('green')
    expect('nope' in odd.statuses).toBe(false)
  })

  it('survives a storage that throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('denied')
      },
      removeItem: () => {},
    }
    expect(loadCheckup(broken)).toEqual(initialCheckup())
    expect(() => saveCheckup(initialCheckup(), broken)).not.toThrow()
  })
})

describe('withMember', () => {
  it('starts a new check-up for another member, and keeps it for the same one', () => {
    const state = withStatus(initialCheckup(), 'vision', 'orange')
    expect(withMember(state, state.memberId)).toBe(state)
    expect(withMember(state, 'U0875')).toEqual(initialCheckup('U0875'))
  })
})
