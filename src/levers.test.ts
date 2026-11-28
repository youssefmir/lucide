import { describe, expect, it } from 'vitest'
import { LEVERS, TOTAL_SHARE, initialStatuses, priorityActions, type LeverStatuses } from './levers'

function statuses(overrides: Partial<LeverStatuses>): LeverStatuses {
  return { ...initialStatuses(), ...overrides }
}

describe('LEVERS', () => {
  it('has the 14 levers of the Lancet 2024 table, adding up to 45.3 %', () => {
    expect(LEVERS).toHaveLength(14)
    const total = LEVERS.reduce((sum, l) => sum + l.share, 0)
    expect(total).toBeCloseTo(TOTAL_SHARE, 5)
  })

  it('is ordered by share, largest first', () => {
    for (let i = 1; i < LEVERS.length; i++) {
      expect(LEVERS[i - 1].share).toBeGreaterThanOrEqual(LEVERS[i].share)
    }
  })
})

describe('priorityActions', () => {
  it('starts with the unknown levers by share when nothing is filled in', () => {
    expect(priorityActions(initialStatuses())).toEqual(['hearing', 'ldl', 'isolation'])
  })

  it('puts the orange levers first, by share, then the unknown ones', () => {
    const all = statuses(Object.fromEntries(LEVERS.map((l) => [l.id, 'green'])))
    const result = priorityActions({ ...all, vision: 'orange', inactivity: 'orange', education: 'unknown' })
    expect(result).toEqual(['inactivity', 'vision', 'education'])
  })

  it('ranks orange above a bigger unknown lever', () => {
    expect(priorityActions(statuses({ alcohol: 'orange' }))[0]).toBe('alcohol')
  })

  it('never returns green levers', () => {
    const all = statuses(Object.fromEntries(LEVERS.map((l) => [l.id, 'green'])))
    expect(priorityActions(all)).toEqual([])
    expect(priorityActions({ ...all, smoking: 'orange' })).toEqual(['smoking'])
  })

  it('returns at most 3', () => {
    const allOrange = statuses(Object.fromEntries(LEVERS.map((l) => [l.id, 'orange'])))
    expect(priorityActions(allOrange)).toEqual(['hearing', 'ldl', 'isolation'])
  })

  it('treats missing statuses as unknown', () => {
    expect(priorityActions({ hearing: 'green', ldl: 'green' })).toEqual(['isolation', 'education', 'depression'])
  })
})
