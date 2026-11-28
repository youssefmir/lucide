// The steps of the check-up, as the tests page lists them, and whether each one is done.

import type { LeverId } from '../levers'
import type { TestId } from '../navigation'
import { QUESTIONNAIRE_LEVERS, answeredCount } from '../screens/questionnaire/rules'
import type { CheckupResults } from '../state/checkup'

export interface Step {
  id: TestId
  title: string
  text: string
  /** What the member needs, shown as a chip. */
  needs: string
  /** The button, before and after the step is done. */
  start: string
  again: string
  /** The lever the step fills in, if it is a single one. */
  lever?: LeverId
  /** Steps that count towards the result. "Hear at 70" is a demo, not a measure. */
  counts: boolean
}

export const STEPS: readonly Step[] = [
  {
    id: 'watch',
    title: 'Your watch',
    text: 'A year of your steps, read from your watch through Thryve.',
    needs: 'Already synced',
    start: 'See the steps',
    again: 'See the steps',
    lever: 'inactivity',
    counts: true,
  },
  {
    id: 'hearing-test',
    title: 'Your hearing',
    text: 'Pick out digits in background noise. Hearing loss is the biggest of the 14 levers.',
    needs: 'Headphones · 2 min',
    start: 'Start the hearing test',
    again: 'Retake the test',
    lever: 'hearing',
    counts: true,
  },
  {
    id: 'hearing-simulator',
    title: 'Hear at 70',
    text: 'A dinner as you could hear it at 70, then with hearing aids.',
    needs: 'Headphones · optional',
    start: 'Play the dinner',
    again: 'Play the dinner',
    counts: false,
  },
  {
    id: 'vision',
    title: 'Your vision',
    text: 'Read a tumbling E from 1 metre, then see a room through a cataract.',
    needs: 'Bank card · 1 metre',
    start: 'Start the vision test',
    again: 'Retake the test',
    lever: 'vision',
    counts: true,
  },
  {
    id: 'questionnaire',
    title: 'The rest',
    text: 'Ten one-tap questions, then the air where you live.',
    needs: '1 min',
    start: 'Answer the questions',
    again: 'Review the answers',
    counts: true,
  },
]

export const QUESTION_COUNT = QUESTIONNAIRE_LEVERS.length

export function isStepDone(id: TestId, results: CheckupResults): boolean {
  switch (id) {
    case 'watch':
      return results.dailySteps !== undefined
    case 'hearing-test':
      return results.hearingSrt !== undefined
    case 'vision':
      return results.visionLogMar !== undefined
    case 'questionnaire':
      return answeredCount(results.answers) >= QUESTION_COUNT
    case 'hearing-simulator':
      return false
  }
}

/** The steps that count, done or not, and the first one left to do. */
export function progress(results: CheckupResults, countWatch = true) {
  const counted = STEPS.filter((s) => s.counts && (countWatch || s.id !== 'watch'))
  const done = counted.filter((s) => isStepDone(s.id, results))
  const next = counted.find((s) => !isStepDone(s.id, results))
  return { done: done.length, total: counted.length, next: next?.id }
}
