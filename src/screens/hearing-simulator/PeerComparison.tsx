// After the beep test: the member's ears against the median of people their age, today and at the
// age on the slider (numbers in peers.ts).

import { AgeComparison } from '../../ui/AgeComparison'
import type { Sex } from './iso7029'
import { ageRange, earsHeadline, rowNote, type PeerRow } from './peers'

export function PeerComparison({ sex, rows }: { sex: Sex; rows: readonly PeerRow[] }) {
  const people = sex === 'female' ? 'women' : 'men'
  return (
    <AgeComparison
      label={`You and ${people} your age`}
      headline={earsHeadline(rows[0])}
      legend={{ typical: `Median for ${people} that age`, you: 'Your ears' }}
      rows={rows.map((row) => ({ label: row.label, typical: row.age, you: row.ears, note: rowNote(sex, row) }))}
      domain={ageRange(rows)}
      format={String}
      better="lower"
      caption={`Medians from the ISO 7029 standard (2000 edition): half of ${people} of each age hear better, half worse.`}
    />
  )
}
