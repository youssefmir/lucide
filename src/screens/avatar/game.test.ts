import { describe, expect, it } from 'vitest'
import { initialStatuses } from '../../levers'
import { achievements, emptyLog, nextReward, points, level, nextCheckin, questStreak, recordProgress, recordQuest, streak, totalXp, XP_FIRST_CHECK, XP_MONTHLY_CHECKIN, XP_QUEST, XP_WELCOME } from './progress'
import { dailyQuest, formatSleep, weeklySteps, type DayValue } from './quest'
import { zoneState, zoneStates, ZONES } from './zones'

const base = { statuses: initialStatuses(), results: { answers: {} } }

describe('zones', () => {
  it('covers every check once', () => {
    expect(new Set(ZONES.map((z) => z.id)).size).toBe(ZONES.length)
  })

  it('starts with every zone to do', () => {
    expect(Object.values(zoneStates(base)).every((s) => s === 'todo')).toBe(true)
  })

  it('reads the lever of a test, and the note of a check', () => {
    expect(zoneState('hearing', { ...base, results: { answers: {}, hearingSrt: -6 }, statuses: { ...base.statuses, hearing: 'orange' } })).toBe('act')
    expect(zoneState('vision', { ...base, results: { answers: {}, visionLogMar: 0 }, statuses: { ...base.statuses, vision: 'green' } })).toBe('done')
    expect(zoneState('falls', { ...base, preventionNotes: { falls: { action: 'x', details: [], savedAt: 1 } } })).toBe('done')
    expect(zoneState('heart', { ...base, preventionNotes: { pressure: { action: 'x', details: [], savedAt: 1, urgent: true } } })).toBe('act')
    expect(zoneState('memory', { ...base, statuses: { ...base.statuses, smoking: 'green' } })).toBe('done')
  })

  it('lights the heart once the resting pulse is taken', () => {
    expect(zoneState('heart', { ...base, results: { answers: {}, restingPulse: 72 } })).toBe('done')
  })

  it('lights the lungs once the breathing rate is taken', () => {
    expect(zoneState('breathing', { ...base, results: { answers: {}, breathsPerMinute: 15 } })).toBe('done')
    expect(zoneState('breathing', { ...base, results: { answers: {}, breathsPerMinute: 15 }, preventionNotes: { breathing: { action: 'x', details: [], savedAt: 1, urgent: true } } })).toBe('act')
  })

  it('lights the leg bones from the falls check itself', () => {
    expect(zoneState('falls', { ...base, results: { answers: {}, chairRiseSeconds: 9.4 } })).toBe('done')
    expect(zoneState('falls', { ...base, results: { answers: {}, chairRiseSeconds: 9.4, fallsPastYear: 'repeated' } })).toBe('act')
    expect(zoneState('falls', { ...base, results: { answers: {}, chairRiseUnfinished: true } })).toBe('act')
    expect(zoneState('falls', { ...base, results: { answers: {}, fallsPastYear: 'none' }, preventionNotes: { falls: { action: 'x', details: [], savedAt: 1, urgent: true } } })).toBe('act')
  })
})

describe('progress', () => {
  const states = { ...zoneStates(base), hearing: 'act' as const, vision: 'done' as const }

  it('gives the same points for a fine result and a result with a step to take', () => {
    const log = recordProgress(emptyLog(), states, '2026-11-28')
    expect(totalXp(log)).toBe(XP_WELCOME + 2 * XP_FIRST_CHECK + XP_MONTHLY_CHECKIN)
    expect(log.firstDone).toEqual({ hearing: '2026-11-28', vision: '2026-11-28' })
  })

  it('counts each zone and each month once', () => {
    const log = recordProgress(emptyLog(), states, '2026-11-28')
    expect(recordProgress(log, states, '2026-11-29')).toBe(log)
    expect(recordProgress(log, states, '2026-12-02').checkins).toEqual(['2026-11', '2026-12'])
  })

  it('keeps a streak of months in a row, and restarts it without penalty', () => {
    const log = { ...emptyLog(), checkins: ['2026-08', '2026-10', '2026-11'] }
    expect(streak(log, '2026-11-28')).toBe(2)
    expect(streak(log, '2026-12-05')).toBe(2)
    expect(streak(log, '2027-02-01')).toBe(0)
    expect(streak({ ...emptyLog(), checkins: ['2026-12', '2027-01'] }, '2027-01-03')).toBe(2)
  })

  it('counts the day\'s quest once a day', () => {
    const once = recordQuest(emptyLog(), '2026-11-28')
    expect(recordQuest(once, '2026-11-28')).toBe(once)
    expect(totalXp(recordQuest(once, '2026-11-29'))).toBe(2 * XP_QUEST)
  })

  it('gives a welcome bonus once, so the first bar never starts empty', () => {
    const joined = recordProgress(emptyLog(), zoneStates(base), '2026-11-28')
    expect(joined.joined).toBe('2026-11-28')
    expect(totalXp(joined)).toBe(XP_WELCOME)
    expect(recordProgress(joined, zoneStates(base), '2026-11-29')).toBe(joined)
  })

  it('keeps a daily quest streak, and a rest day keeps it too', () => {
    let log = recordQuest(emptyLog(), '2026-11-26')
    log = recordQuest(log, '2026-11-27', 'rest')
    log = recordQuest(log, '2026-11-28')
    expect(questStreak(log, '2026-11-28')).toBe(3)
    expect(questStreak(log, '2026-11-29')).toBe(3)
    expect(questStreak(log, '2026-11-30')).toBe(0)
    expect(log.restQuests).toEqual(['2026-11-27'])
  })

  it('unlocks achievements for showing up, including a rest day', () => {
    let log = recordProgress(emptyLog(), states, '2026-11-28')
    log = recordQuest(log, '2026-11-28', 'rest')
    const list = achievements(log, states, '2026-11-28')
    expect(list.filter((a) => a.unlocked).map((a) => a.id)).toEqual(['first', 'senses', 'rest'])
    expect(points(list)).toBe(50 + 100 + 50)
  })

  it('points to the closest reward still locked, with its progress', () => {
    const list = achievements(recordProgress(emptyLog(), states, '2026-11-28'), states, '2026-11-28')
    expect(nextReward(list)).toMatchObject({ id: 'half', current: 2, target: 4 })
  })

  it('computes levels and the next check-in', () => {
    expect(level(0)).toMatchObject({ level: 1, title: 'Starter', into: 0 })
    expect(level(350)).toMatchObject({ level: 2, title: 'Explorer', into: 50, toNext: 250 })
    expect(level(99_999).title).toBe('Champion')
    expect(nextCheckin('2026-12-15')).toBe('2027-01-01')
  })
})

function days(from: string, values: [number, number?][]): DayValue[] {
  const start = new Date(`${from}T12:00:00Z`).getTime()
  return values.map(([steps, sleepMinutes], i) => ({
    day: new Date(start + i * 86_400_000).toISOString().slice(0, 10),
    steps,
    sleepMinutes,
  }))
}

describe('dailyQuest', () => {
  const steady = (n: number, steps: number, sleep = 450) => Array.from({ length: n }, () => [steps, sleep] as [number, number])

  it('never pushes after a short night: rest counts', () => {
    const quest = dailyQuest(days('2026-09-01', [...steady(30, 8000), [8000, 340]]))
    expect(quest.kind).toBe('rest')
    expect(quest.why).toContain('5 h 40')
  })

  it('spots walking that slipped over weeks, and turns it into a quest', () => {
    const quest = dailyQuest(days('2026-08-01', [...steady(56, 9000), ...steady(28, 6000)]))
    expect(quest.kind).toBe('drift')
    expect(quest.why).toContain('33 % less')
  })

  it('brings a low day back to the usual, and nudges a usual day a little', () => {
    expect(dailyQuest(days('2026-10-01', [...steady(27, 7000), [4000, 450]]))).toMatchObject({ kind: 'walk', steps: 6900 })
    expect(dailyQuest(days('2026-10-01', steady(28, 7000)))).toMatchObject({ kind: 'keep', steps: 7400 })
  })

  it('uses the changepoint numbers when walking dropped', () => {
    const quest = dailyQuest(days('2026-10-01', steady(28, 6000)), 'day', { since: '2026-08-25', before: 8900, after: 6100, change: -0.31 })
    expect(quest).toMatchObject({ kind: 'drift' })
    expect(quest.why).toContain('31 % less since 25 August')
  })

  it('waits for two weeks of data', () => {
    expect(dailyQuest(days('2026-11-01', steady(5, 7000))).kind).toBe('none')
  })

  it('works on weekly means too', () => {
    const weeks = Array.from({ length: 12 }, (_, i) => ({ day: `2025-${String(1 + Math.floor(i / 4)).padStart(2, '0')}-0${1 + (i % 4)}`, steps: 5000, sleepMinutes: 420 }))
    expect(dailyQuest(weeks, 'week').kind).toBe('keep')
    expect(formatSleep(420)).toBe('7 h')
  })
})

describe('weeklySteps', () => {
  it('averages daily steps by Monday-based week and keeps the last weeks', () => {
    const weeks = weeklySteps(days('2026-11-02', [[1000], [3000], [2000], [2000], [2000], [2000], [2000], [7000]]), 'day')
    expect(weeks).toEqual([{ week: '2026-11-02', steps: 2000 }, { week: '2026-11-09', steps: 7000 }])
    expect(weeklySteps(days('2026-01-05', Array.from({ length: 140 }, () => [5000] as [number])), 'day')).toHaveLength(12)
  })
})
