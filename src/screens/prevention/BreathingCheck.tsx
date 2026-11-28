import { useState } from 'react'
import { StepNav } from '../../ui/StepNav'
import { BreathingRate } from './breathing/BreathingRate'
import { useCheckup } from '../../state/CheckupContext'
import { Button } from '../../ui'
import { AddToSummary } from '../../ui/AddToSummary'
import { downloadText } from '../../ui/download'
import { choiceOf } from '../questionnaire/rules'
import { CareNote } from './shared'

const SOURCE = 'https://www.has-sante.fr/jcms/p_3118475/fr/detecter-et-diagnostiquer-la-bpco-meme-sans-symptome-apparent'
const FOLLOW_UP = 'Tell your GP about the symptoms or exposures you recorded. Ask whether a breathing test such as spirometry would help.'
const SYMPTOMS = ['Cough that keeps coming back', 'Frequent phlegm', 'Breathlessness on everyday outings', 'Recurring chest infections'] as const

type Step = 'rate' | 'symptoms'
const STEPS: { id: Step; name: string }[] = [
  { id: 'rate', name: 'Your breathing rate' },
  { id: 'symptoms', name: 'Symptoms that last' },
]

export function BreathingCheck() {
  const { results, setResults } = useCheckup()
  const [step, setStep] = useState<Step>('rate')
  const rate = results.breathsPerMinute
  const smoking = choiceOf(results.answers, 'smoking')
  const [symptoms, setSymptoms] = useState<string[]>([])
  const [exposure, setExposure] = useState(false)
  const observations = [
    ...symptoms,
    ...(smoking === 'yes' ? ['Current smoking reported'] : []),
    ...(exposure ? ['Past smoking or exposure to dust or fumes reported'] : []),
  ]
  const followUp = observations.length > 0
  const rateLine = rate !== undefined && `Breathing rate at rest: ${rate} breaths a minute (${results.breathingMethod === 'camera' ? 'camera estimate' : 'counted over 30 seconds'})`

  return (
    <div className="grid gap-8">
      <StepNav label="Steps of the breathing check" steps={STEPS} current={step} onSelect={setStep} />
      {step === 'rate' ? (
        <BreathingRate
          value={rate}
          method={results.breathingMethod}
          onDone={(value, method) => setResults({ breathsPerMinute: value, breathingMethod: method })}
          onRedo={() => setResults({ breathsPerMinute: undefined, breathingMethod: undefined })}
          onNext={() => setStep('symptoms')}
        />
      ) : (
        <div className="grid max-w-2xl gap-8">
          <div className="space-y-4">
            <fieldset>
              <legend className="text-[26px] leading-[1.15] font-medium tracking-[-0.03em] text-balance sm:text-[32px]">Which of these keep coming back?</legend>
              <div className="mt-6 border-t border-line">
              {SYMPTOMS.map((symptom) => (
                <label key={symptom} className="flex min-h-14 cursor-pointer items-center gap-3 border-b border-line text-lg">
                  <input type="checkbox" className="size-5 accent-ink" checked={symptoms.includes(symptom)} onChange={(e) => {
                    const checked = e.currentTarget.checked
                    setSymptoms((prev) => checked ? [...prev, symptom] : prev.filter((item) => item !== symptom))
                  }} />
                  {symptom}
                </label>
              ))}
              </div>
            </fieldset>
            <label className="flex min-h-14 cursor-pointer items-center gap-3 border-b border-line text-lg">
              <input type="checkbox" className="size-5 accent-ink" checked={exposure} onChange={(e) => setExposure(e.currentTarget.checked)} />
              Past smoking or regular exposure to dust or fumes
            </label>
            {smoking === 'yes' && <p className="text-sm text-muted">Your memory check already records that you smoke.</p>}
          </div>
          <div className="space-y-3">
            {followUp && <CareNote>
              <p>{FOLLOW_UP}</p>
            </CareNote>}
            {followUp && (
              <div className="flex flex-wrap gap-3">
                <AddToSummary topic="breathing" note={{ action: FOLLOW_UP, details: [...observations, ...(rateLine ? [rateLine] : [])] }} />
                <Button variant="link" onClick={() => downloadText('lucide-breathing-summary.txt', [
                  'Lucide breathing summary', new Date().toLocaleDateString('en-GB'), '', ...observations, '', SOURCE,
                ])}>Download symptom summary</Button>
              </div>
            )}
            <a href={SOURCE} className="inline-block text-sm underline underline-offset-4">About GP assessment and spirometry</a>
          </div>
        </div>
      )}
    </div>
  )
}
