// The member's mobility time against people their age, today and at 70 (norms.ts).

import { comparisonRows, normCaption, peopleWord, personWord, tableFor, typicalLegend, typicalOf } from '../../ageNorms'
import { useMemberAgeSex } from '../../state/memberAgeSex'
import { AgeComparison } from '../../ui/AgeComparison'
import { CHAIR_NORMS, TUG_NORMS, mobilityHeadline, mobilityNote } from './norms'

export function MobilityComparison({ test, seconds }: { test: 'walk' | 'chair'; seconds: number }) {
  const { sex, age, known } = useMemberAgeSex()
  const norms = test === 'walk' ? TUG_NORMS : CHAIR_NORMS
  const rows = comparisonRows(tableFor(norms, sex), age, seconds)
  if (!known || rows.length === 0) return null
  const top = Math.max(seconds, ...rows.map((row) => row.typical))
  return (
    <div className="w-full border-t border-line pt-5">
      <AgeComparison
        label={`You and ${peopleWord(norms, sex)} your age`}
        headline={mobilityHeadline(seconds, typicalOf(rows, 'now'), typicalOf(rows, 'later'), personWord(norms, sex))}
        legend={{ typical: typicalLegend(norms, sex), you: 'You' }}
        rows={rows.map((row) => ({ ...row, note: mobilityNote(row.you, row.typical) }))}
        domain={[0, Math.ceil(top * 1.25)]}
        format={(s) => `${s.toFixed(1)} s`}
        better="lower"
        caption={normCaption(norms)}
      />
    </div>
  )
}
