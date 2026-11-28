// Every word of the watch section, in one place. Written to docs/COPY.md and run through the
// humanizer skill. Figures come from docs/FACTS.md (through rules.ts), Alan services from docs/ALAN.md.

import type { MemberListItem } from '../../../server/data/watch-summary.types'
import { getLever } from '../../levers'
import { SLEEP_STUDY, STEPS_STUDY, type StepsBand } from './rules'

const integer = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })
const oneDecimal = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const dayMonthYear = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/** 3826 -> "3,826". */
export const formatInt = (n: number) => integer.format(n)

/** Minutes -> hours with one decimal: 364 -> "6.1". */
export const formatHours = (minutes: number) => oneDecimal.format(minutes / 60)

/** 25 -> "25 %", with a no-break space, as in the rest of the app. */
export const percent = (n: number) => `${n} %`

/** "2025-10-03" -> "3 Oct", or "3 Oct 2025". */
export function formatDay(day: string, withYear = false): string {
  return (withYear ? dayMonthYear : dayMonth).format(new Date(`${day}T00:00:00Z`))
}

const minimal = formatInt(STEPS_STUDY.minimal.steps)
const optimal = formatInt(STEPS_STUDY.optimal.steps)
const inactivity = getLever('inactivity')

export interface Step {
  title: string
  text: string
}

const alanPlay: Step = {
  title: 'Join an Alan Play step challenge',
  text: 'Daily challenges, with points to spend in the Alan Shop.',
}

export const COPY = {
  // The two-tone title and the lede of the section.
  quiet: 'What your watch already knows.',
  title: 'Your steps.',
  lede: 'A year of steps from your watch, and the daily target worth aiming for.',

  connected: 'Connected to your watch via Thryve',
  member: (m: MemberListItem) =>
    `${m.sex === 'female' ? 'Woman' : 'Man'}, ${m.ageBand.replace('-', ' to ')} · ${m.source}`,
  pickerHint: 'Press and hold to open another member',

  stepsLabel: 'Steps a day, last 90 days',
  stepsUnit: 'steps a day',
  stepsWindow: (from: string, to: string) => `Your average from ${formatDay(from)} to ${formatDay(to, true)}.`,
  stepsYear: (mean: number, year: number) => `Over the whole of ${year}: ${formatInt(mean)} a day.`,
  leverShare: `${inactivity.label} is linked to ${percent(inactivity.share)} of dementia cases worldwide.`,

  status: {
    'below-minimal': 'Act on it',
    minimal: 'On track',
    optimal: 'Optimal',
    unknown: 'No data',
  } satisfies Record<StepsBand, string>,

  stepsChart: (year: number) => `Steps a day, week by week, in ${year}`,
  minimalLine: `${minimal} · ${percent(STEPS_STUDY.minimal.lowerRiskPercent)} lower risk`,
  optimalLine: `${optimal} · ${percent(STEPS_STUDY.optimal.lowerRiskPercent)} lower risk`,
  stepsSource: [
    `In a study of ${formatInt(STEPS_STUDY.participants)} UK adults, ${minimal} steps a day were linked to a ${percent(STEPS_STUDY.minimal.lowerRiskPercent)} lower risk of dementia.`,
    `At ${optimal} steps, the risk was ${percent(STEPS_STUDY.optimal.lowerRiskPercent)} lower.`,
    `${STEPS_STUDY.citation}.`,
  ].join(' '),

  todoLabel: 'What to do',
  /** The steps to take, by where the member stands. `gap` is the steps a day still missing. */
  todo: (band: StepsBand, gap: number | null): Step[] => {
    const more = gap !== null && gap > 0 ? `That's about ${formatInt(gap)} more than you walk now.` : ''
    switch (band) {
      case 'below-minimal':
        return [
          { title: `Walk ${minimal} steps a day`, text: more },
          { title: `Then aim for ${optimal}`, text: 'The dose the study calls optimal.' },
          alanPlay,
        ]
      case 'minimal':
        return [
          { title: `Stay above ${minimal} steps a day`, text: "You're past the first level of the study." },
          { title: `Aim for ${optimal}`, text: `${more} The study calls it the optimal dose.`.trim() },
          alanPlay,
        ]
      case 'optimal':
        return [
          { title: `Keep walking ${optimal} steps a day or more`, text: "You're past the dose the study calls optimal." },
          alanPlay,
        ]
      default:
        return [
          { title: 'Wear your watch every day', text: 'Lucide reads your steps over your last 90 days.' },
          alanPlay,
        ]
    }
  },
  noDoctor: 'No doctor to see for this one: start walking.',

  sleepLabel: 'Sleep, a side signal',
  sleepTag: 'Not one of the 14 levers',
  sleepUnit: 'hours a night',
  shortNights: (share: number) =>
    `${percent(share)} of your nights lasted ${SLEEP_STUDY.shortSleepHours} hours or less.`,
  sleepChart: (year: number) => `Hours of sleep a night, week by week, in ${year}`,
  sleepLine: `${SLEEP_STUDY.shortSleepHours} h`,
  sleepSource: [
    `At 50 or 60, sleeping ${SLEEP_STUDY.shortSleepHours} hours or less instead of 7 is linked to a ${SLEEP_STUDY.higherRiskPercent.at50} to ${percent(SLEEP_STUDY.higherRiskPercent.at60)} higher risk of dementia.`,
    "The Lancet Commission doesn't count sleep among its 14 factors, for lack of enough evidence.",
    `${SLEEP_STUDY.citation}.`,
  ].join(' '),
  noSleep: 'Your watch sent no sleep data.',

  weekOf: (monday: string) => `Week of ${formatDay(monday)}`,
  stepsValue: (steps: number) => `${formatInt(steps)} steps a day`,
  sleepValue: (minutes: number) => `${formatHours(minutes)} h a night`,
  noData: 'No data',
  showNumbers: 'Show the numbers',
  tableWeek: 'Week of',
  tableSteps: 'Steps a day',
  tableSleep: 'Sleep a night',

  smallPrint: 'Synthetic watch data from Thryve.',
  loading: 'Reading your watch data…',
  notFound: (id: string) => `No member ${id} in the Thryve data.`,
  loadError: "The watch data didn't load.",
  retry: 'Try again',
  openPicker: 'Choose a member',
  next: 'Next',

  picker: {
    title: 'Open a member',
    subtitle: 'Demo tool: 1,000 synthetic members from Thryve.',
    search: 'Search by ID, sex, age or watch',
    demo: 'Demo members',
    all: 'All members',
    none: 'No member matches.',
    loading: 'Loading the members…',
    error: "The member list didn't load.",
    close: 'Close',
    current: 'Current',
  },
}
