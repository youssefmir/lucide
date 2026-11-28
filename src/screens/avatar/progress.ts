// The game layer: experience points and levels, a daily quest streak, a monthly check-in streak and
// achievements. Classic mechanics, bent to Alan's Play rules: reward showing up, never the number,
// no pushing someone run down, no shaming.
//
// - A check gives the same points whether its result is fine or asks for a step.
// - A rest quest done on a tired day keeps the daily streak, like any other quest.
// - A missed month restarts the monthly streak, with no penalty and no message that blames.
// - Joining gives a welcome bonus, so the first level bar never starts empty.

import type { ZoneId, ZoneState } from './zones'

export const XP_WELCOME = 50
export const XP_FIRST_CHECK = 100
export const XP_MONTHLY_CHECKIN = 50
export const XP_QUEST = 20
export const XP_PER_LEVEL = 300

export const LEVEL_TITLES = ['Starter', 'Explorer', 'Regular', 'Keeper', 'Guardian', 'Champion'] as const

export interface GameLog {
  /** The day the member first opened the game (YYYY-MM-DD): the welcome bonus. */
  joined?: string
  /** The day each zone was first done (YYYY-MM-DD). */
  firstDone: Partial<Record<ZoneId, string>>
  /** The months with at least one check (YYYY-MM), in order. */
  checkins: string[]
  /** The days the member said they did the day's quest (YYYY-MM-DD). On trust: nothing is tracked. */
  quests: string[]
  /** Among them, the days the quest was a rest quest. */
  restQuests: string[]
  /** The day each achievement was first seen unlocked (YYYY-MM-DD): the date on its stamp. */
  stamps?: Record<string, string>
}

export const emptyLog = (): GameLog => ({ firstDone: {}, checkins: [], quests: [], restQuests: [] })

/** Records the welcome, the zones done for the first time today, and this month's check-in. Pure. */
export function recordProgress(log: GameLog, states: Record<ZoneId, ZoneState>, today: string): GameLog {
  const firstDone = { ...log.firstDone }
  let changed = !log.joined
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
  return { ...log, joined: log.joined ?? today, firstDone, checkins }
}

/** The day's quest, done: once a day. A rest quest is recorded as such. */
export function recordQuest(log: GameLog, today: string, kind?: string): GameLog {
  if (log.quests.includes(today)) return log
  return {
    ...log,
    quests: [...log.quests, today].sort(),
    restQuests: kind === 'rest' ? [...log.restQuests, today].sort() : log.restQuests,
  }
}

export function totalXp(log: GameLog): number {
  return (
    (log.joined ? XP_WELCOME : 0) +
    Object.keys(log.firstDone).length * XP_FIRST_CHECK +
    log.checkins.length * XP_MONTHLY_CHECKIN +
    log.quests.length * XP_QUEST
  )
}

export function level(xp: number) {
  const n = Math.floor(xp / XP_PER_LEVEL) + 1
  const into = xp % XP_PER_LEVEL
  return {
    level: n,
    title: LEVEL_TITLES[Math.min(n, LEVEL_TITLES.length) - 1],
    into,
    toNext: XP_PER_LEVEL - into,
    share: into / XP_PER_LEVEL,
  }
}

function shiftDay(day: string, days: number): string {
  return new Date(Date.parse(`${day}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
}

/** Days in a row with the day's quest done, ending today or yesterday (today may not be done yet). */
export function questStreak(log: GameLog, today: string): number {
  const done = new Set(log.quests)
  let day = done.has(today) ? today : shiftDay(today, -1)
  let count = 0
  while (done.has(day)) {
    count++
    day = shiftDay(day, -1)
  }
  return count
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

export type AchievementIcon = 'star' | 'senses' | 'half' | 'whole' | 'flame' | 'moon' | 'calendar'

export interface Achievement {
  id: string
  title: string
  /** How to earn it, shown before and after. */
  how: string
  /** Alan Play points it gives (Alan Play: points to spend in the Alan Shop, docs/ALAN.md). */
  points: number
  /** Its medal colour and icon. */
  color: string
  icon: AchievementIcon
  /** Progress towards it, e.g. 3 of 4 organs. */
  current: number
  target: number
  /** True when it needs time (days or months in a row), not just an action today. */
  takesTime?: boolean
  unlocked: boolean
}

export function achievements(log: GameLog, states: Record<ZoneId, ZoneState>, today: string): Achievement[] {
  const lit = Object.values(states).filter((s) => s !== 'todo').length
  const senses = (['hearing', 'vision'] as ZoneId[]).filter((zone) => states[zone] !== 'todo').length
  const list: Omit<Achievement, 'unlocked'>[] = [
    { id: 'first', title: 'First step', how: 'Do your first check', points: 50, color: '#7b5be6', icon: 'star', current: lit, target: 1 },
    { id: 'senses', title: 'Sharp senses', how: 'Check your hearing and your vision', points: 100, color: '#2f9fd6', icon: 'senses', current: senses, target: 2 },
    { id: 'half', title: 'Halfway', how: 'Light up 4 organs', points: 150, color: '#1fa38f', icon: 'half', current: lit, target: 4 },
    { id: 'whole', title: 'Whole body', how: 'Light up all 8 organs', points: 300, color: '#d39b00', icon: 'whole', current: lit, target: 8 },
    { id: 'roll', title: 'On a roll', how: 'Do the quest 3 days in a row', points: 100, color: '#f07c2b', icon: 'flame', current: questStreak(log, today), target: 3, takesTime: true },
    { id: 'rest', title: 'Rest counts', how: 'Take a rest day after a short night', points: 50, color: '#4a68d9', icon: 'moon', current: log.restQuests.length, target: 1 },
    { id: 'regular', title: 'Regular', how: 'Check in 2 months in a row', points: 150, color: '#43a047', icon: 'calendar', current: streak(log, today), target: 2, takesTime: true },
  ]
  return list.map((a) => ({ ...a, current: Math.min(a.current, a.target), unlocked: a.current >= a.target }))
}

/** Dates the achievements unlocked for the first time today. Pure; returns the same log if none. */
export function recordStamps(log: GameLog, list: Achievement[], today: string): GameLog {
  const fresh = list.filter((a) => a.unlocked && !log.stamps?.[a.id])
  if (!fresh.length) return log
  return { ...log, stamps: { ...log.stamps, ...Object.fromEntries(fresh.map((a) => [a.id, today])) } }
}

/** The Alan Play points earned so far: the sum of the unlocked achievements. */
export function points(list: Achievement[]): number {
  return list.filter((a) => a.unlocked).reduce((sum, a) => sum + a.points, 0)
}

/**
 * The next reward to aim for: one the member can move today (an action, not a wait), the closest to
 * done; ties go to the smaller target. A far-off goal makes a poor next step.
 */
export function nextReward(list: Achievement[]): Achievement | undefined {
  const locked = list.filter((a) => !a.unlocked)
  const now = locked.filter((a) => !a.takesTime)
  return (now.length ? now : locked).sort((a, b) => b.current / b.target - a.current / a.target || a.target - b.target)[0]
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

const days = (value: unknown) => (Array.isArray(value) ? value.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) : [])

export function loadLog(memberId: string, storage: Storage | undefined = browserStorage()): GameLog {
  try {
    const all = JSON.parse(storage?.getItem(KEY) ?? '{}') as Record<string, Partial<GameLog>>
    const saved = all[memberId]
    if (!saved) return emptyLog()
    return {
      ...(typeof saved.joined === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.joined) && { joined: saved.joined }),
      firstDone: typeof saved.firstDone === 'object' && saved.firstDone ? saved.firstDone : {},
      checkins: Array.isArray(saved.checkins) ? saved.checkins.filter((m) => /^\d{4}-\d{2}$/.test(m)) : [],
      quests: days(saved.quests),
      restQuests: days(saved.restQuests),
      ...(typeof saved.stamps === 'object' && saved.stamps && { stamps: saved.stamps as Record<string, string> }),
    }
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
