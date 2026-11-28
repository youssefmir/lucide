// The type 2 diabetes check, done in Lucide: Assurance Maladie's 8-item FINDRISC form, one question at
// a time, with the BMI worked out here from height and weight (shared with the memory check). The
// score is kept in the check-up, so the avatar and the summary know what to do with it.
// Source and bands: docs/FACTS.md, section 15. Points, not a probability and not a diagnosis.

import { useEffect, useState } from 'react'
import { DEMO_MEMBERS } from '../../members'
import { useAuth } from '../../state/AuthContext'
import { useCheckup } from '../../state/CheckupContext'
import { Button, cx } from '../../ui'
import { AddToSummary } from '../../ui/AddToSummary'
import { AlanLinks, ALAN_MO } from '../../ui/alan'
import { ANSWER_KEYS, choiceOf, HEIGHT_CM, unroundedBmi, WEIGHT_KG } from '../questionnaire/rules'
import { bmiPoints, diabetesBand, diabetesScore, DIABETES_FIELDS, type DiabetesAnswers, type DiabetesField } from './rules'

const SOURCE = 'https://www.ameli.fr/assure/evaluez-votre-risque-de-diabete'
const FOLLOW_UP = 'Show this result to your GP. They can advise whether a fasting blood glucose test is appropriate.'

/** The questions in order; BMI is asked as height and weight. */
const ORDER: DiabetesField[] = ['age', 'family', 'waist', 'activity', 'diet', 'medication', 'glucose', 'bmi']
/** Answers the member can work on, with what changes the points. */
const CHANGEABLE: Partial<Record<DiabetesField, string>> = {
  waist: 'Waist measurement',
  activity: '30 minutes of activity a day',
  diet: 'Fruit or vegetables every day',
  bmi: 'Body mass index',
}
const BANDS = [
  { label: 'Low', from: 0, color: '#43a047' },
  { label: 'Slightly elevated', from: 7, color: '#9bbf3a' },
  { label: 'Moderate', from: 12, color: '#e0a400' },
  { label: 'High', from: 15, color: '#f07c2b' },
  { label: 'Very high', from: 21, color: '#e04e63' },
]

const WAIST_BY_SEX = {
  male: ['Below 94 cm', '94 to 102 cm', 'Above 102 cm'],
  female: ['Below 80 cm', '80 to 88 cm', 'Above 88 cm'],
} as const

function Option({ label, selected, onSelect }: { label: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cx(
        'flex min-h-14 w-full items-center justify-between gap-4 border-b border-line py-3 text-left text-lg transition-colors',
        selected ? 'text-ink' : 'text-ink/80 hover:text-ink',
      )}
    >
      {label}
      <span
        aria-hidden
        className={cx('size-5 shrink-0 rounded-full border-2', selected ? 'border-ink bg-ink shadow-[inset_0_0_0_3px_#fff]' : 'border-line')}
      />
    </button>
  )
}

export function DiabetesCheck() {
  const { results, setAnswers: setSharedAnswers, setResults } = useCheckup()
  const { user } = useAuth()
  const sex = DEMO_MEMBERS.find((m) => m.memberId === user?.memberId)?.sex
  const sharedBmi = unroundedBmi(results.answers)
  const [answers, setAnswers] = useState<DiabetesAnswers>(() => (sharedBmi !== null ? { bmi: bmiPoints(sharedBmi) } : {}))
  const [step, setStep] = useState(0)
  const [height, setHeight] = useState(() => String(results.answers[ANSWER_KEYS.heightCm] ?? ''))
  const [weight, setWeight] = useState(() => String(results.answers[ANSWER_KEYS.weightKg] ?? ''))
  const hasDiabetes = choiceOf(results.answers, 'diabetes') === 'yes'
  const score = diabetesScore(answers)
  const done = step >= ORDER.length && score !== undefined

  // Keep the result in the check-up, so the avatar lights up and the summary can use it.
  useEffect(() => {
    if (done && results.findriscScore !== score) setResults({ findriscScore: score })
  }, [done, score, results.findriscScore, setResults])

  if (hasDiabetes) {
    return (
      <div className="max-w-xl space-y-3 text-lg">
        <p>This check is for people without a diabetes diagnosis.</p>
        <p className="text-muted">Keep the follow-up you agreed with your care team.</p>
      </div>
    )
  }

  if (done) {
    const band = BANDS.findLast((b) => score >= b.from)!
    const changeable = ORDER.filter((field) => CHANGEABLE[field] && (answers[field] ?? 0) > 0)
    return (
      <div className="grid max-w-3xl gap-10">
        <div>
          <p className="text-muted">Your FINDRISC score</p>
          <p className="mt-1 text-5xl font-semibold tracking-[-0.04em]">
            {score} <span className="text-2xl font-medium" style={{ color: band.color }}>{band.label}</span>
          </p>
          <div className="mt-5 flex gap-1" aria-hidden>
            {BANDS.map((b) => (
              <div key={b.label} className="h-2 flex-1 rounded-full" style={{ background: b.label === band.label ? b.color : `${b.color}33` }} />
            ))}
          </div>
          <div className="mt-2 hidden justify-between text-xs text-muted sm:flex" aria-hidden>
            {BANDS.map((b) => (
              <span key={b.label}>{b.label}</span>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">
            {diabetesBand(score)} on Assurance Maladie's 8-question form. These are points, not a diagnosis.
          </p>
        </div>

        {changeable.length > 0 && (
          <div>
            <h3 className="text-xl font-medium">Points you can work on</h3>
            <ul className="mt-3">
              {changeable.map((field) => (
                <li key={field} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
                  <span>{CHANGEABLE[field]}</span>
                  <span className="text-muted tabular-nums">{answers[field]} {answers[field] === 1 ? 'point' : 'points'}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-4">
          <h3 className="text-xl font-medium">Next step</h3>
          <p className="text-lg">{FOLLOW_UP}</p>
          <AlanLinks guide={ALAN_MO} label="Mo and the Alan Clinic" />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <AddToSummary topic="diabetes" note={{ action: FOLLOW_UP, details: [`FINDRISC from reported answers · ${diabetesBand(score)} (${score} points)`] }} />
            <Button variant="link" onClick={() => setStep(0)}>
              Change my answers
            </Button>
          </div>
          <a className="inline-block text-sm text-muted underline underline-offset-4" href={SOURCE}>
            The FINDRISC form, from Assurance Maladie
          </a>
        </div>
      </div>
    )
  }

  const field = ORDER[Math.min(step, ORDER.length - 1)]
  const spec = DIABETES_FIELDS[field]
  const choose = (points: number) => {
    setAnswers((previous) => ({ ...previous, [field]: points }))
    setStep((s) => s + 1)
  }

  // Height and weight: the BMI is worked out here and shared with the memory check.
  const h = Number(height)
  const w = Number(weight)
  const validBody = h >= HEIGHT_CM.min && h <= HEIGHT_CM.max && w >= WEIGHT_KG.min && w <= WEIGHT_KG.max
  const bmi = validBody ? w / (h / 100) ** 2 : null

  return (
    <div className="max-w-xl">
      <div className="flex items-center gap-3 text-sm text-muted">
        <span className="tabular-nums">
          {step + 1} of {ORDER.length}
        </span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${(step / ORDER.length) * 100}%` }} />
        </div>
      </div>

      {field === 'bmi' ? (
        <div className="mt-8">
          <h3 className="text-2xl font-medium tracking-[-0.03em]">Your height and weight</h3>
          <p className="mt-1 text-muted">Lucide works out your body mass index.</p>
          <div className="mt-6 grid grid-cols-2 gap-4">
            <label className="grid gap-1.5">
              <span className="text-sm text-muted">Height (cm)</span>
              <input inputMode="numeric" className="h-14 rounded-xl border border-line bg-white px-4 text-2xl" value={height} onChange={(e) => setHeight(e.currentTarget.value.replace(/[^\d]/g, ''))} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-sm text-muted">Weight (kg)</span>
              <input inputMode="numeric" className="h-14 rounded-xl border border-line bg-white px-4 text-2xl" value={weight} onChange={(e) => setWeight(e.currentTarget.value.replace(/[^\d]/g, ''))} />
            </label>
          </div>
          <p className="mt-3 min-h-6 text-muted">{bmi !== null && `BMI ${bmi.toFixed(1)}`}</p>
          <div className="mt-4 flex items-center gap-5">
            <Button
              disabled={bmi === null}
              onClick={() => {
                setSharedAnswers({ [ANSWER_KEYS.heightCm]: h, [ANSWER_KEYS.weightKg]: w })
                choose(bmiPoints(bmi!))
              }}
            >
              See my result
            </Button>
            <Button variant="link" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <h3 className="text-2xl font-medium tracking-[-0.03em]">{spec.label}</h3>
          <div className="mt-4 border-t border-line">
            {spec.options.map(([label, points], i) => (
              <Option
                key={points}
                label={field === 'waist' && sex ? WAIST_BY_SEX[sex][i] : label}
                selected={answers[field] === points}
                onSelect={() => choose(points)}
              />
            ))}
          </div>
          {step > 0 && (
            <Button variant="link" className="mt-5" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
