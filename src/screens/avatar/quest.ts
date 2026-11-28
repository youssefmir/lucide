// Today's quest, from the member's own watch data (Thryve): hard enough to motivate, and never
// pushing someone who slept badly. A rest day is a valid answer. The only health threshold is the
// short night of docs/FACTS.md section 5 (6 hours or less); every other number is the member's own.
//
// The drift check is the prevention side of Thryve's "Spot it early" challenge: it spots a habit
// that is slipping (walking that dropped over weeks), never a disease, and turns it into a quest.

export interface DayValue {
  /** YYYY-MM-DD. For weekly data, the Monday of the week. */
  day: string
  steps?: number
  sleepMinutes?: number
}

export type QuestKind = 'rest' | 'drift' | 'walk' | 'keep' | 'none'

export interface Quest {
  kind: QuestKind
  title: string
  why: string
  /** The step goal, when the quest has one. */
  steps?: number
  /** The facts behind the quest, for the "why this quest?" view. */
  facts: string[]
}

/** 6 hours or less (docs/FACTS.md, section 5: Sabia 2021). */
export const SHORT_NIGHT_MINUTES = 360
/** A drop of at least a fifth over the last 4 weeks, against the 8 weeks before. A game rule. */
export const DRIFT_SHARE = 0.2

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined)
const roundTo = (value: number, step: number) => Math.round(value / step) * step
const formatSteps = (steps: number) => steps.toLocaleString('en')

export function formatSleep(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}

function dayMonth(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
}

function monthName(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleString('en', { month: 'long', timeZone: 'UTC' })
}

/**
 * @param days the member's values, in any order; days without data are skipped.
 * @param granularity 'day' for daily data (live Thryve), 'week' for weekly means (the summary file).
 */
export function dailyQuest(
  days: DayValue[],
  granularity: 'day' | 'week' = 'day',
  /** A changepoint found in the steps (ruptures.ts). When walking dropped, the quest uses its numbers. */
  stepsRupture?: { since: string; before: number; after: number; change: number },
): Quest {
  const sorted = [...days].sort((a, b) => a.day.localeCompare(b.day))
  const steps = sorted.filter((d) => typeof d.steps === 'number' && d.steps > 0)
  const sleep = sorted.filter((d) => typeof d.sleepMinutes === 'number' && d.sleepMinutes > 0)
  const per = granularity === 'day' ? 1 : 7
  const lately = granularity === 'day' ? 'last night' : 'a night lately'

  // 1. A short night: a gentle quest, and rest counts.
  const lastSleep = sleep.at(-1)
  if (lastSleep && lastSleep.sleepMinutes! <= SHORT_NIGHT_MINUTES) {
    return {
      kind: 'rest',
      title: 'Take it easy: a 10-minute stretch',
      why: `You slept ${formatSleep(lastSleep.sleepMinutes!)} ${lately}. A lighter day counts, and so does rest.`,
      facts: [`Sleep ${lately}: ${formatSleep(lastSleep.sleepMinutes!)}`, 'A short night is 6 hours or less.'],
    }
  }

  if (steps.length < Math.ceil(14 / per)) {
    return { kind: 'none', title: 'Connect your watch for a daily quest', why: 'Lucide needs two weeks of steps.', facts: [] }
  }

  // 2. A habit slipping over weeks: the changepoint when there is one, else the last 4 weeks against
  // the 8 before.
  if (stepsRupture && stepsRupture.change <= -DRIFT_SHARE) {
    const after = formatSteps(roundTo(stepsRupture.after, 100))
    const before = formatSteps(roundTo(stepsRupture.before, 100))
    return {
      kind: 'drift',
      title: 'Plan two short walks this week',
      why: `You've walked ${Math.round(-stepsRupture.change * 100)} % less since ${dayMonth(stepsRupture.since)}: about ${after} steps a day, down from ${before}.`,
      steps: roundTo(stepsRupture.before, 100),
      facts: [`Since ${dayMonth(stepsRupture.since)}: ${after} steps a day`, `Before: ${before} steps a day`],
    }
  }
  const recent = steps.slice(-Math.ceil(28 / per))
  const before = steps.slice(-Math.ceil(84 / per), -Math.ceil(28 / per))
  const recentMean = mean(recent.map((d) => d.steps!))!
  const beforeMean = mean(before.map((d) => d.steps!))
  if (beforeMean !== undefined && before.length >= Math.ceil(28 / per) && beforeMean >= 2000) {
    const drop = 1 - recentMean / beforeMean
    if (drop >= DRIFT_SHARE) {
      return {
        kind: 'drift',
        title: 'Plan two short walks this week',
        why: `You've walked ${Math.round(drop * 100)} % less since ${monthName(recent[0].day)}: about ${formatSteps(roundTo(recentMean, 100))} steps a day, down from ${formatSteps(roundTo(beforeMean, 100))}.`,
        steps: roundTo(beforeMean, 100),
        facts: [
          `Last 4 weeks: ${formatSteps(roundTo(recentMean, 100))} steps a day`,
          `The 8 weeks before: ${formatSteps(roundTo(beforeMean, 100))} steps a day`,
        ],
      }
    }
  }

  // 3. Below your usual: back to it. 4. At your usual: a little more.
  const usual = roundTo(recentMean, 100)
  const last = steps.at(-1)!.steps!
  if (last < usual * 0.9) {
    return {
      kind: 'walk',
      title: `Walk ${formatSteps(usual)} steps today`,
      why: `${granularity === 'day' ? 'Yesterday' : 'Last week'} you walked ${formatSteps(roundTo(last, 100))} steps a day. Today, back to your usual.`,
      steps: usual,
      facts: [`Your usual: ${formatSteps(usual)} steps a day (last 4 weeks)`],
    }
  }
  const goal = roundTo(usual * 1.05, 100)
  return {
    kind: 'keep',
    title: `Try ${formatSteps(goal)} steps today`,
    why: `A little more than your usual ${formatSteps(usual)}. Good sleep${lastSleep ? ` (${formatSleep(lastSleep.sleepMinutes!)})` : ''} makes it a good day for it.`,
    steps: goal,
    facts: [`Your usual: ${formatSteps(usual)} steps a day (last 4 weeks)`],
  }
}

export interface WeekPoint {
  /** The Monday of the week (YYYY-MM-DD). */
  week: string
  steps: number
}

function mondayOf(day: string): string {
  const date = new Date(`${day}T12:00:00Z`)
  const shift = (date.getUTCDay() + 6) % 7
  return new Date(date.getTime() - shift * 86_400_000).toISOString().slice(0, 10)
}

/** Mean daily steps per week, for the last `count` weeks with steps. Daily data is averaged by week. */
export function weeklySteps(days: DayValue[], granularity: 'day' | 'week', count = 12): WeekPoint[] {
  const withSteps = days.filter((d) => typeof d.steps === 'number' && d.steps > 0)
  let weeks: WeekPoint[]
  if (granularity === 'week') {
    weeks = withSteps.map((d) => ({ week: d.day, steps: d.steps! }))
  } else {
    const byWeek = new Map<string, number[]>()
    for (const d of withSteps) {
      const week = mondayOf(d.day)
      byWeek.set(week, [...(byWeek.get(week) ?? []), d.steps!])
    }
    weeks = [...byWeek].map(([week, values]) => ({ week, steps: values.reduce((a, b) => a + b, 0) / values.length }))
  }
  return weeks.sort((a, b) => a.week.localeCompare(b.week)).slice(-count)
}
