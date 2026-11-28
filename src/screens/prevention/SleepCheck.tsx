import { useState } from 'react'
import type { MemberDetail } from '../../../server/data/watch-summary.types'
import { useNavigation } from '../../navigation'
import { Button, Card } from '../../ui'
import { AddToSummary } from '../../ui/AddToSummary'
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

export function SleepCheck({ member }: { member: MemberDetail | null }) {
  const { goTo } = useNavigation()
  const [answers, setAnswers] = useState<Partial<Record<Symptom, Choice>>>({})
  const minutes = member?.sleep.meanMinutes
  const responses = Object.values(answers)
  const hasSymptom = responses.includes('yes')
  const answeredAll = responses.length === Object.keys(SYMPTOMS).length

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-4">
        <h3 className="text-xl font-medium">Sleep and breathing</h3>
        <p>Think about what you notice during the day and what someone has observed while you sleep.</p>
        {(Object.keys(SYMPTOMS) as Symptom[]).map((key) => (
          <fieldset key={key} className="border-t border-line pt-3">
            <legend className="pt-2 font-medium">{SYMPTOMS[key]}</legend>
            <div className="flex flex-wrap gap-x-5">
              {CHOICES.map(([value, text]) => (
                <label className="flex min-h-11 cursor-pointer items-center gap-2" key={value}>
                  <input
                    className="size-5 accent-ink"
                    type="radio"
                    name={`sleep-${key}`}
                    checked={answers[key] === value}
                    onChange={() => setAnswers((previous) => ({ ...previous, [key]: value }))}
                  />
                  {text}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </Card>
      <div className="space-y-4">
        <Card className="space-y-2">
          <h4 className="font-medium">Sleep duration and breathing</h4>
          {typeof minutes === 'number' && member && (
            <p>Thryve demo history averaged {(minutes / 60).toFixed(1)} hours of sleep across {member.sleep.nights} recorded nights in {member.year}.</p>
          )}
          <p className="text-sm text-muted">Use your observations to answer these questions. A sleep study measures breathing.</p>
          {member && <Button variant="link" onClick={() => goTo('watch')}>View demo sleep history</Button>}
        </Card>
        {hasSymptom ? (
          <>
            <CareNote><p>{FOLLOW_UP}</p></CareNote>
            <AddToSummary topic="sleepBreathing" note={{
              action: FOLLOW_UP,
              details: (Object.keys(SYMPTOMS) as Symptom[]).filter((key) => answers[key] === 'yes').map((key) => SYMPTOMS[key]),
            }} />
          </>
        ) : answeredAll && (
          <CareNote><p>If you are unsure what happens at night or symptoms appear later, bring it up with your GP.</p></CareNote>
        )}
        <a className="inline-block text-sm underline underline-offset-4" href={SOURCE}>Sleep apnoea from Assurance Maladie</a>
      </div>
    </div>
  )
}
