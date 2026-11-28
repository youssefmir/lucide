import { useState } from 'react'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Card } from '../../ui'
import { AddToSummary } from '../../ui/AddToSummary'
import { downloadText } from '../../ui/download'
import { choiceOf } from '../questionnaire/rules'
import { CareNote } from './shared'

const SOURCE = 'https://www.has-sante.fr/jcms/p_3118475/fr/detecter-et-diagnostiquer-la-bpco-meme-sans-symptome-apparent'
const FOLLOW_UP = 'Tell your GP about the symptoms or exposures you recorded. Ask whether a breathing test such as spirometry would help.'
const SYMPTOMS = ['Cough that keeps coming back', 'Frequent phlegm', 'Breathlessness on everyday outings', 'Recurring chest infections'] as const

export function BreathingCheck() {
  const { results } = useCheckup()
  const smoking = choiceOf(results.answers, 'smoking')
  const [symptoms, setSymptoms] = useState<string[]>([])
  const [exposure, setExposure] = useState(false)
  const observations = [
    ...symptoms,
    ...(smoking === 'yes' ? ['Current smoking reported'] : []),
    ...(exposure ? ['Past smoking or exposure to dust or fumes reported'] : []),
  ]
  const followUp = observations.length > 0

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-4">
        <h3 className="text-xl font-medium">Breathing symptoms</h3>
        <fieldset className="space-y-3">
          <legend className="mb-2">Mark symptoms that persist or keep returning.</legend>
          {SYMPTOMS.map((symptom) => (
            <label key={symptom} className="flex min-h-9 cursor-pointer items-center gap-3">
              <input type="checkbox" className="size-5 accent-ink" checked={symptoms.includes(symptom)} onChange={(e) => {
                const checked = e.currentTarget.checked
                setSymptoms((prev) => checked ? [...prev, symptom] : prev.filter((item) => item !== symptom))
              }} />
              {symptom}
            </label>
          ))}
        </fieldset>
        <label className="flex min-h-9 cursor-pointer items-center gap-3">
          <input type="checkbox" className="size-5 accent-ink" checked={exposure} onChange={(e) => setExposure(e.currentTarget.checked)} />
          Past smoking or regular exposure to dust or fumes
        </label>
        {smoking === 'yes' && <p className="text-sm text-muted">Your memory check already records that you smoke.</p>}
      </Card>
      <div className="space-y-3">
        {followUp && <CareNote>
          <p>{FOLLOW_UP}</p>
        </CareNote>}
        {followUp && (
          <div className="flex flex-wrap gap-3">
            <AddToSummary topic="breathing" note={{ action: FOLLOW_UP, details: observations }} />
            <Button variant="link" onClick={() => downloadText('lucide-breathing-summary.txt', [
              'Lucide breathing summary', new Date().toLocaleDateString('en-GB'), '', ...observations, '', SOURCE,
            ])}>Download symptom summary</Button>
          </div>
        )}
        <a href={SOURCE} className="inline-block text-sm underline underline-offset-4">About GP assessment and spirometry</a>
      </div>
    </div>
  )
}
