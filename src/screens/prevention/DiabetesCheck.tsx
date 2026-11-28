import { useState } from 'react'
import { useCheckup } from '../../state/CheckupContext'
import { Card } from '../../ui'
import { AddToSummary } from '../../ui/AddToSummary'
import { choiceOf, unroundedBmi } from '../questionnaire/rules'
import { bmiPoints, diabetesBand, diabetesFields, diabetesScore, DIABETES_FIELDS, type DiabetesAnswers } from './rules'
import { CareNote, fieldClass } from './shared'

const SOURCE = 'https://www.ameli.fr/assure/evaluez-votre-risque-de-diabete'
const FOLLOW_UP = 'Show this result to your GP. They can advise whether a fasting blood glucose test is appropriate.'
const BMI_GUIDE = 'https://www.ameli.fr/assure/sante/themes/surpoids-obesite-adulte/calcul-imc-bilan-medical'

export function DiabetesCheck() {
  const { results } = useCheckup()
  const sharedBmi = unroundedBmi(results.answers)
  const [answers, setAnswers] = useState<DiabetesAnswers>({})
  const [overrideBmi, setOverrideBmi] = useState(false)
  const [diagnosis, setDiagnosis] = useState<boolean>()
  const hasDiabetes = diagnosis ?? (choiceOf(results.answers, 'diabetes') === 'yes')
  const reusedBmi = sharedBmi !== null && !overrideBmi
  const activeAnswers = reusedBmi ? { ...answers, bmi: bmiPoints(sharedBmi) } : answers
  const score = hasDiabetes ? undefined : diabetesScore(activeAnswers)

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card className="space-y-4">
        <div className="space-y-2">
          <h3 className="text-xl font-medium">Type 2 diabetes</h3>
          <p>Answer the FINDRISC questions to see which factors are worth discussing with your GP.</p>
        </div>
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-ink"
            checked={hasDiabetes}
            onChange={(event) => setDiagnosis(event.currentTarget.checked)}
          />
          I already have diabetes
        </label>
        {!hasDiabetes && (
          <div className="grid gap-4 sm:grid-cols-2">
            {diabetesFields.map((field) => (
              <label key={field} className="grid content-start gap-1.5">
                <span>{DIABETES_FIELDS[field].label}</span>
                <select
                  className={fieldClass}
                  value={activeAnswers[field] ?? ''}
                  disabled={field === 'bmi' && reusedBmi}
                  onChange={(event) => {
                    const value = event.currentTarget.value
                    setAnswers((previous) => ({ ...previous, [field]: value === '' ? undefined : Number(value) }))
                  }}
                >
                  <option value="">Choose an answer</option>
                  {DIABETES_FIELDS[field].options.map(([label, points]) => (
                    <option key={points} value={points}>{label}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}
        {!hasDiabetes && sharedBmi !== null && (
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="size-5 accent-ink"
              checked={reusedBmi}
              onChange={(event) => setOverrideBmi(!event.currentTarget.checked)}
            />
            Use BMI from the memory check ({sharedBmi.toFixed(1)})
          </label>
        )}
        {!hasDiabetes && !reusedBmi && <a className="inline-block underline underline-offset-4" href={BMI_GUIDE}>Calculate your BMI</a>}
      </Card>
      <div className="space-y-4">
        {hasDiabetes ? (
          <CareNote><p>This check is for people without a diabetes diagnosis. Continue the follow-up plan you agreed with your care team.</p></CareNote>
        ) : score === undefined ? (
          <Card><p>Answer all eight questions to see your FINDRISC result.</p></Card>
        ) : (
          <CareNote>
            <p className="font-medium">FINDRISC result · {diabetesBand(score)} ({score} points)</p>
            <p>{FOLLOW_UP}</p>
          </CareNote>
        )}
        {score !== undefined && <AddToSummary topic="diabetes" note={{
          action: FOLLOW_UP, details: [`FINDRISC from reported answers · ${diabetesBand(score)} (${score} points)`],
        }} />}
        <a className="inline-block text-sm underline underline-offset-4" href={SOURCE}>FINDRISC from Assurance Maladie</a>
      </div>
    </div>
  )
}
