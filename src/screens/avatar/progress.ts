// The game layer: experience points and a monthly check-in streak.
//
// Rule of the Play challenge, and ours: reward showing up, never the number. A check gives the same
// points whether its result is fine or asks for a step. A month with at least one check keeps the
// streak; missing a month restarts it, with no penalty and no message that shames.

import type { ZoneId, ZoneState } from './zones'

export const XP_FIRST_CHECK = 100
export const XP_MONTHLY_CHECKIN = 50
export const XP_PER_LEVEL = 300
export const XP_QUEST = 20

export interface GameLog {
  /** The day each zone was first done (YYYY-MM-DD). */
  firstDone: Partial<Record<ZoneId, string>>
  /** The months with at least one check (YYYY-MM), in order. */
  checkins: string[]
  /** The days the member said they did the day's quest (YYYY-MM-DD). On trust: nothing is tracked. */
  quests: string[]
}

export const emptyLog = (): GameLog => ({ firstDone: {}, checkins: [], quests: [] })

/** Records the zones done for the first time today, and today's month as a check-in. Pure. */
export function recordProgress(log: GameLog, states: Record<ZoneId, ZoneState>, today: string): GameLog {
  const firstDone = { ...log.firstDone }
  let changed = false
  for (const [zone, state] of Object.entries(states) as [ZoneId, ZoneState][]) {
    if (state !== 'todo' && !firstDone[zone]) {
      firstDone[zone] = today
      changed = true
    }
  }
  const anyDone = Object.values(states).some((state) => state !== 'todo')
  const month = today.slice(0, 7)
  const checkins = anyDone && !log.checkins.includes(month) ? [...log.checkins, month].sort() : log.checkins
  if (!changed && checkins === log.checkins) return log
  return { ...log, firstDone, checkins }
}

/** The day's quest, done: once a day. */
export function recordQuest(log: GameLog, today: string): GameLog {
  return log.quests.includes(today) ? log : { ...log, quests: [...log.quests, today] }
}

export function totalXp(log: GameLog): number {
  return (
    Object.keys(log.firstDone).length * XP_FIRST_CHECK +
    log.checkins.length * XP_MONTHLY_CHECKIN +
    log.quests.length * XP_QUEST
  )
}

export function level(xp: number) {
  const n = Math.floor(xp / XP_PER_LEVEL) + 1
  const into = xp % XP_PER_LEVEL
  return { level: n, into, toNext: XP_PER_LEVEL - into, share: into / XP_PER_LEVEL }
}

function previousMonth(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
}

/** Months in a row with a check, ending this month or last month (this month may not have one yet). */
export function streak(log: GameLog, today: string): number {
  const months = new Set(log.checkins)
  let month = today.slice(0, 7)
  if (!months.has(month)) month = previousMonth(month)
  let count = 0
  while (months.has(month)) {
    count++
    month = previousMonth(month)
  }
  return count
}

/** The first day of next month, for "Next check-in". */
export function nextCheckin(today: string): string {
  const [y, m] = today.slice(0, 7).split('-').map(Number)
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
}

// Storage, per member, in this browser.

const KEY = 'lucide.game.v1'
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

function browserStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

export function loadLog(memberId: string, storage: Storage | undefined = browserStorage()): GameLog {
  try {
    const all = JSON.parse(storage?.getItem(KEY) ?? '{}') as Record<string, Partial<GameLog>>
    const saved = all[memberId]
    if (!saved) return emptyLog()
    const firstDone = typeof saved.firstDone === 'object' && saved.firstDone ? saved.firstDone : {}
    const checkins = Array.isArray(saved.checkins) ? saved.checkins.filter((m) => /^\d{4}-\d{2}$/.test(m)) : []
    const quests = Array.isArray(saved.quests) ? saved.quests.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) : []
    return { firstDone, checkins, quests }
  } catch {
    return emptyLog()
  }
}

export function saveLog(memberId: string, log: GameLog, storage: Storage | undefined = browserStorage()): void {
  try {
    const all = JSON.parse(storage?.getItem(KEY) ?? '{}') as Record<string, GameLog>
    all[memberId] = log
    storage?.setItem(KEY, JSON.stringify(all))
  } catch {
    // Private mode: the game still works for this visit.
  }
}
