// The member's acuity against people their age, today and at 70 (norms.ts).

import { comparisonRows, normCaption, peopleWord, personWord, tableFor, typicalLegend, typicalOf } from '../../ageNorms'
import { useMemberAgeSex } from '../../state/memberAgeSex'
import { AgeComparison } from '../../ui/AgeComparison'
import { ACUITY_NORMS, acuityHeadline, acuityNote, chartTenths, formatChartTenths } from './norms'

export function AcuityComparison({ logMAR }: { logMAR: number }) {
  const { sex, age, known } = useMemberAgeSex()
  const table = tableFor(ACUITY_NORMS, sex).map((norm) => ({ ...norm, value: chartTenths(norm.value) }))
  const you = chartTenths(logMAR)
  const rows = comparisonRows(table, age, you)
  if (!known || rows.length === 0) return null
  return (
    <div className="border-t border-line pt-6">
      <AgeComparison
        label={`You and ${peopleWord(ACUITY_NORMS, sex)} your age`}
        headline={acuityHeadline(you, typicalOf(rows, 'now'), typicalOf(rows, 'later'), personWord(ACUITY_NORMS, sex))}
        legend={{ typical: typicalLegend(ACUITY_NORMS, sex), you: 'You' }}
        rows={rows.map((row) => ({ ...row, note: acuityNote(row.you, row.typical) }))}
        domain={[0, 10]}
        format={formatChartTenths}
        better="higher"
        caption={`${normCaption(ACUITY_NORMS)} Our chart stops at 10/10.`}
      />
    </div>
  )
}
