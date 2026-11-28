import { useState, type FormEvent } from 'react'
import { StepNav } from '../../ui/StepNav'
import { PulseRate } from './pulse/PulseRate'
import { useCheckup } from '../../state/CheckupContext'
import { Button } from '../../ui'
import { AddToSummary } from '../../ui/AddToSummary'
import { downloadText } from '../../ui/download'
import { choiceOf, leverStatus } from '../questionnaire/rules'
import { HOME_PRESSURE_KEYS, pressureFollowUp, readHomePressure, validPressure, type HomePressure } from './rules'
import { CareNote, fieldClass } from './shared'

const SOURCE = 'https://www.ameli.fr/assure/sante/bons-gestes/soins/prendre-tension-arterielle-domicile'
const SAMPLE = { systolic: 142, diastolic: 88 }
const FOLLOW_UP = {
  routine: 'Share these home readings with your GP at your next review.',
  review: 'Your home average meets the threshold for review. Arrange a visit with your GP and take your readings.',
  urgent: 'This average is very high. Seek urgent medical advice now. In France, call 15 or 112 for severe symptoms such as chest pain, major breathing difficulty or sudden speech problems.',
}

function PressureSummary({ pressure, sample = false }: { pressure: HomePressure; sample?: boolean }) {
  return (
    <CareNote>
      <p className="font-medium">{sample ? 'Example home average' : 'Saved home average'} {pressure.systolic}/{pressure.diastolic} mmHg</p>
      <p>{FOLLOW_UP[pressureFollowUp(pressure)]}</p>
    </CareNote>
  )
}

type Step = 'pulse' | 'pressure'
const STEPS: { id: Step; name: string }[] = [
  { id: 'pulse', name: 'Resting pulse' },
  { id: 'pressure', name: 'Blood pressure' },
]

export function HeartCheck() {
  const { results, setAnswers, setStatus, setResults } = useCheckup()
  const [step, setStep] = useState<Step>('pulse')
  const saved = readHomePressure(results.answers)
  const [entry, setEntry] = useState<HomePressure>()
  const [error, setError] = useState('')
  const [showSample, setShowSample] = useState(false)
  const history = [
    ['smoking', 'Smoking'],
    ['ldl', 'High cholesterol'],
    ['hypertension', 'High blood pressure reported'],
    ['diabetes', 'Diabetes reported'],
  ] as const
  const reported = history.filter(([key]) => choiceOf(results.answers, key) === 'yes').map(([, text]) => text)

  function savePressure(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const systolic = Number(form.get('systolic'))
    const diastolic = Number(form.get('diastolic'))
    if (!validPressure(systolic, diastolic)) {
      setError('Enter two positive values, with the top number higher than the bottom number.')
      return
    }
    const patch = { [HOME_PRESSURE_KEYS.systolic]: systolic, [HOME_PRESSURE_KEYS.diastolic]: diastolic }
    setAnswers(patch)
    setStatus('hypertension', leverStatus('hypertension', { ...results.answers, ...patch }))
    setEntry(undefined)
    setError('')
    setShowSample(false)
  }

  function clearPressure() {
    const patch = { [HOME_PRESSURE_KEYS.systolic]: 'unknown', [HOME_PRESSURE_KEYS.diastolic]: 'unknown' } as const
    setAnswers(patch)
    setStatus('hypertension', leverStatus('hypertension', { ...results.answers, ...patch }))
    setEntry({ systolic: 0, diastolic: 0 })
    setError('')
    setShowSample(false)
  }

  function exportPressure(pressure: HomePressure) {
    downloadText('lucide-blood-pressure.txt', [
      'Lucide home blood pressure', '',
      `Average from home readings: ${pressure.systolic}/${pressure.diastolic} mmHg`,
      '',
      FOLLOW_UP[pressureFollowUp(pressure)],
      '',
      'Bring your full record of the individual readings to the appointment.',
      SOURCE,
    ])
  }

  return (
    <div className="grid gap-8">
      <StepNav label="Steps of the heart check" steps={STEPS} current={step} onSelect={setStep} />
      {step === 'pulse' ? (
        <PulseRate
          value={results.restingPulse}
          onDone={(bpm) => setResults({ restingPulse: bpm })}
          onRedo={() => setResults({ restingPulse: undefined })}
          onNext={() => setStep('pressure')}
        />
      ) : (
        <div className="grid max-w-2xl gap-8">
          <div className="space-y-4">
            <h2 className="text-[26px] leading-[1.15] font-medium tracking-[-0.03em] text-balance sm:text-[32px]">What is your home average?</h2>
            <p className="text-lg">From a home log taken with an upper-arm cuff, following your GP’s instructions.</p>
            <p className="text-sm text-muted">The French home protocol uses three measurements each morning and evening for three days.</p>
            <form className="space-y-3" onSubmit={savePressure}>
              <div className="grid grid-cols-2 gap-3">
                {(['systolic', 'diastolic'] as const).map((key) => (
                  <label className="grid gap-1.5" key={key}>
                    <span>{key === 'systolic' ? 'Top number (mmHg)' : 'Bottom number (mmHg)'}</span>
                    <input
                      className={fieldClass}
                      name={key}
                      type="number"
                      min="1"
                      step="any"
                      inputMode="decimal"
                      required
                      value={(entry ?? saved)?.[key] || ''}
                      onChange={(event) => setEntry({
                        ...(entry ?? saved ?? { systolic: 0, diastolic: 0 }),
                        [key]: event.currentTarget.valueAsNumber || 0,
                      })}
                    />
                  </label>
                ))}
              </div>
              {error && <p role="alert" className="text-sm">{error}</p>}
              <div className="flex flex-wrap gap-3">
                <Button type="submit">Save home average</Button>
                {saved && <Button variant="link" onClick={clearPressure}>Clear reading</Button>}
              </div>
            </form>
            <div className="flex flex-wrap items-center gap-4">
              <a className="text-sm underline underline-offset-4" href={SOURCE}>How to take readings</a>
              <Button variant="link" onClick={() => setShowSample((visible) => !visible)}>
                {showSample ? 'Hide sample' : 'See sample readings'}
              </Button>
            </div>
          </div>
          <div className="space-y-4">
            {saved && (
              <>
                <PressureSummary pressure={saved} />
                <div className="flex flex-wrap gap-3">
                  <AddToSummary topic="pressure" note={{
                    action: FOLLOW_UP[pressureFollowUp(saved)],
                    details: [`Home average reported by the member · ${saved.systolic}/${saved.diastolic} mmHg`],
                    ...(pressureFollowUp(saved) === 'urgent' && { urgent: true }),
                  }} />
                  <Button variant="link" onClick={() => exportPressure(saved)}>Download blood pressure summary</Button>
                </div>
              </>
            )}
            {showSample && <PressureSummary pressure={SAMPLE} sample />}
            {(reported.length > 0 || typeof results.dailySteps === 'number') && (
              <p className="text-sm text-muted">
                {reported.length > 0 && `From your memory check: ${reported.join(', ').toLowerCase()}. `}
                {typeof results.dailySteps === 'number' && `Your watch: ${Math.round(results.dailySteps).toLocaleString('en')} steps a day on average.`}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
