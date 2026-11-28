// Sleep and breathing: three questions, one per screen, then what to tell the GP. Signs of sleep
// apnoea from Assurance Maladie (SOURCE). The watch's sleep average, when there is one, sits under
// the questions as one line.

import { useState } from 'react'
import type { MemberDetail } from '../../../server/data/watch-summary.types'
import { Button } from '../../ui'
import { AddToSummary } from '../../ui/AddToSummary'
import { OptionList, OptionRow } from '../../ui/OptionRow'
import { CareNote } from './shared'

const SOURCE = 'https://www.ameli.fr/assure/sante/themes/apnee-du-sommeil/symptomes-diagnostic-evolution'
const FOLLOW_UP = 'Tell your GP about the symptoms you noticed. They can decide whether you need a sleep study.'
const SYMPTOMS = {
  snoring: 'Has someone noticed loud, frequent snoring?',
  pauses: 'Has someone noticed pauses in your breathing or gasping during sleep?',
  sleepiness: 'Do you often feel very sleepy during the day?',
} as const

const CHOICES = [
  ['yes', 'Yes'],
  ['no', 'No'],
  ['unsure', 'Not sure'],
] as const

type Symptom = keyof typeof SYMPTOMS
type Choice = (typeof CHOICES)[number][0]
const ORDER = Object.keys(SYMPTOMS) as Symptom[]

export function SleepCheck({ member }: { member: MemberDetail | null }) {
  const [answers, setAnswers] = useState<Partial<Record<Symptom, Choice>>>({})
  const [step, setStep] = useState(0)
  const minutes = member?.sleep.meanMinutes
  const done = step >= ORDER.length
  const yes = ORDER.filter((key) => answers[key] === 'yes')

  function answer(key: Symptom, value: Choice) {
    setAnswers((previous) => ({ ...previous, [key]: value }))
    window.setTimeout(() => setStep((s) => s + 1), 250)
  }

  return (
    <div className="max-w-2xl">
      {!done ? (
        <>
          <div className="flex items-center gap-3 text-sm text-muted">
            <span className="tabular-nums">
              {step + 1} of {ORDER.length}
            </span>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
              <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${((step + 1) / ORDER.length) * 100}%` }} />
            </div>
          </div>
          <h2 className="mt-8 text-[26px] leading-[1.15] font-medium tracking-[-0.03em] text-balance sm:text-[32px]">{SYMPTOMS[ORDER[step]]}</h2>
          <div className="mt-6">
            <OptionList label={SYMPTOMS[ORDER[step]]}>
              {CHOICES.map(([value, text]) => (
                <OptionRow key={value} label={text} selected={answers[ORDER[step]] === value} onSelect={() => answer(ORDER[step], value)} />
              ))}
            </OptionList>
          </div>
          {step > 0 && (
            <Button variant="link" className="mt-5" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
        </>
      ) : (
        <div className="grid gap-5">
          {yes.length > 0 ? (
            <>
              <CareNote>
                <p className="text-[22px] leading-snug font-medium tracking-[-0.02em]">{FOLLOW_UP}</p>
              </CareNote>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <AddToSummary topic="sleepBreathing" note={{ action: FOLLOW_UP, details: yes.map((key) => SYMPTOMS[key]) }} />
                <Button variant="link" onClick={() => setStep(0)}>
                  Change my answers
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-[22px] leading-snug font-medium tracking-[-0.02em]">
                Nothing to report tonight. If you are unsure what happens at night, or symptoms appear later, bring it up with your GP.
              </p>
              <Button variant="link" className="justify-self-start" onClick={() => setStep(0)}>
                Change my answers
              </Button>
            </>
          )}
        </div>
      )}
      <p className="mt-8 text-sm text-muted">
        {typeof minutes === 'number' && member && `Your watch: ${(minutes / 60).toFixed(1)} hours of sleep a night on average in ${member.year}. `}
        <a className="underline decoration-ink/25 underline-offset-4 hover:text-ink" href={SOURCE}>
          Sleep apnoea, from Assurance Maladie
        </a>
      </p>
    </div>
  )
}
