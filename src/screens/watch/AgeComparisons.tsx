// The member's steps and sleep against people their age, today and at 70 (norms.ts).

import {
  comparisonRows,
  normCaption,
  peopleWord,
  personWord,
  tableFor,
  typicalLegend,
  typicalOf,
} from '../../ageNorms'
import { useMemberAgeSex } from '../../state/memberAgeSex'
import { Card } from '../../ui'
import { AgeComparison } from '../../ui/AgeComparison'
import { formatHours, formatInt } from './copy'
import { SLEEP_NORMS, STEPS_NORMS, sleepHeadline, sleepNote, stepsHeadline, stepsNote } from './norms'

export function StepsComparison({ steps }: { steps: number }) {
  const { sex, age, known } = useMemberAgeSex()
  const rows = comparisonRows(tableFor(STEPS_NORMS, sex), age, steps)
  if (!known || rows.length === 0) return null
  const top = Math.max(steps, ...rows.map((row) => row.typical))
  return (
    <Card>
      <AgeComparison
        label={`You and ${peopleWord(STEPS_NORMS, sex)} your age`}
        headline={stepsHeadline(steps, typicalOf(rows, 'now'), typicalOf(rows, 'later'), personWord(STEPS_NORMS, sex))}
        legend={{ typical: typicalLegend(STEPS_NORMS, sex), you: 'You, last 90 days' }}
        rows={rows.map((row) => ({ ...row, note: stepsNote(row.you, row.typical) }))}
        domain={[0, Math.ceil((top * 1.15) / 1000) * 1000]}
        format={formatInt}
        better="higher"
        caption={normCaption(STEPS_NORMS)}
      />
    </Card>
  )
}

export function SleepComparison({ minutes }: { minutes: number }) {
  const { sex, age, known } = useMemberAgeSex()
  const rows = comparisonRows(tableFor(SLEEP_NORMS, sex), age, minutes)
  if (!known || rows.length === 0) return null
  const values = [minutes, ...rows.map((row) => row.typical)]
  return (
    <Card>
      <AgeComparison
        label={`You and ${peopleWord(SLEEP_NORMS, sex)} your age`}
        headline={sleepHeadline(minutes, typicalOf(rows, 'now'), personWord(SLEEP_NORMS, sex))}
        legend={{ typical: typicalLegend(SLEEP_NORMS, sex), you: 'You' }}
        rows={rows.map((row) => ({ ...row, note: sleepNote(row.you, row.typical) }))}
        domain={[Math.floor(Math.min(...values) / 60 - 0.5) * 60, Math.ceil(Math.max(...values) / 60 + 0.5) * 60]}
        format={(m) => `${formatHours(m)} h`}
        better="neither"
        caption={normCaption(SLEEP_NORMS)}
      />
    </Card>
  )
}
