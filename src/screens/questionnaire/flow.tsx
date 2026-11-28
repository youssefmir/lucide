// The questionnaire, one question per screen: the question, one line on why it matters, the answers
// as rows. A tap saves the answer and moves on, unless the answer brings a tip (what to do, or how to
// find out after "I don't know"): then the tip shows, with a Next button. The PHQ-2 asks its two items
// on two screens. Rules in ./rules.ts, copy in ./content.ts.

import { useEffect, useRef, useState } from 'react'
import { Button } from '../../ui'
import { OptionList, OptionRow } from '../../ui/OptionRow'
import { PollutionCard } from '../pollution/PollutionCard'
import { CARDS, CHOICES, PHQ2_OPTIONS, SKIP_LABEL, shareSentence, type BodyCard, type Card, type Phq2Card, type YesNoCard } from './content'
import {
  ANSWER_KEYS,
  bmi,
  bodySkipped,
  choiceOf,
  isAnswered,
  leverStatus,
  measureOf,
  parseHeightCm,
  parseWeightKg,
  phq2Item,
  phq2Skipped,
  type Answers,
  type QuestionnaireLeverId,
} from './rules'

export type OnAnswer = (lever: QuestionnaireLeverId, patch: Answers) => void

type Step = { kind: 'card'; card: Card; item?: 'interest' | 'down' } | { kind: 'air' }

export const STEPS: Step[] = [
  ...CARDS.flatMap((card): Step[] =>
    card.kind === 'phq2' ? [{ kind: 'card', card, item: 'interest' }, { kind: 'card', card, item: 'down' }] : [{ kind: 'card', card }],
  ),
  { kind: 'air' },
]

function stepDone(step: Step, answers: Answers, airDone: boolean): boolean {
  if (step.kind === 'air') return airDone
  if (step.card.kind === 'phq2') {
    const key = step.item === 'interest' ? ANSWER_KEYS.phq2Interest : ANSWER_KEYS.phq2Down
    return phq2Skipped(answers) || phq2Item(answers, key) !== undefined
  }
  return isAnswered(step.card.lever, answers)
}

/** Where to start: the first question not answered yet. */
export function firstOpenStep(answers: Answers, airDone: boolean): number {
  const i = STEPS.findIndex((step) => !stepDone(step, answers, airDone))
  return i === -1 ? STEPS.length - 1 : i
}

function Heading({ card, sub }: { card: Card; sub?: string }) {
  return (
    <div>
      <h2 className="text-[26px] leading-[1.15] font-medium tracking-[-0.03em] text-balance sm:text-[32px]">{card.question}</h2>
      {sub && <p className="mt-3 text-xl font-medium tracking-[-0.02em] text-balance">{sub}</p>}
      {card.kind === 'yesno' && card.note && <p className="mt-2 text-lg text-muted">{card.note}</p>}
      <p className="mt-3 text-muted">{shareSentence(card.lever, card.linkedTo)}</p>
    </div>
  )
}

function Tip({ text, onNext }: { text: string; onNext: () => void }) {
  return (
    <div role="status" className="mt-6 grid gap-4">
      <p className="text-lg leading-relaxed">{text}</p>
      <Button className="justify-self-start" onClick={onNext}>
        Next
      </Button>
    </div>
  )
}

function YesNoStep({ card, answers, onAnswer, onNext }: { card: YesNoCard; answers: Answers; onAnswer: OnAnswer; onNext: (wait?: boolean) => void }) {
  const choice = choiceOf(answers, card.lever)
  const tip = choice === 'unknown' ? card.unknownHint : leverStatus(card.lever, answers) === 'orange' ? card.fix : undefined
  return (
    <>
      <Heading card={card} />
      <div className="mt-6">
        <OptionList label={card.question}>
          {CHOICES.map(({ value, label }) => (
            <OptionRow
              key={value}
              label={label}
              selected={choice === value}
              onSelect={() => {
                const next = { ...answers, [card.lever]: value }
                onAnswer(card.lever, { [card.lever]: value })
                const brings = value === 'unknown' ? card.unknownHint : leverStatus(card.lever, next) === 'orange' ? card.fix : undefined
                if (!brings) onNext(true)
              }}
            />
          ))}
        </OptionList>
      </div>
      {tip && <Tip text={tip} onNext={() => onNext()} />}
    </>
  )
}

function Phq2Step({ card, item, answers, onAnswer, onNext }: { card: Phq2Card; item: 'interest' | 'down'; answers: Answers; onAnswer: OnAnswer; onNext: (wait?: boolean, skip?: number) => void }) {
  const key = item === 'interest' ? ANSWER_KEYS.phq2Interest : ANSWER_KEYS.phq2Down
  const text = card.items.find((i) => i.key === item)?.text
  const skipped = phq2Skipped(answers)
  const value = skipped ? undefined : phq2Item(answers, key)
  const tip = item === 'down' && leverStatus('depression', answers) === 'orange' ? card.fix : undefined
  return (
    <>
      <Heading card={card} sub={text} />
      <div className="mt-6">
        <OptionList label={text}>
          {PHQ2_OPTIONS.map((option) => (
            <OptionRow
              key={option.value}
              label={option.label}
              selected={value === option.value}
              onSelect={() => {
                const patch = { [key]: option.value, [ANSWER_KEYS.phq2Skip]: 'no' as const }
                onAnswer('depression', patch)
                const orange = item === 'down' && leverStatus('depression', { ...answers, ...patch }) === 'orange'
                if (!orange) onNext(true)
              }}
            />
          ))}
          <OptionRow
            label={SKIP_LABEL}
            selected={skipped}
            onSelect={() => {
              onAnswer('depression', { [ANSWER_KEYS.phq2Skip]: 'yes' })
              // Skipping skips both items.
              onNext(true, item === 'interest' ? 2 : 1)
            }}
          />
        </OptionList>
      </div>
      {tip && <Tip text={tip} onNext={() => onNext()} />}
    </>
  )
}

const shown = (value: number | undefined) => (value === undefined ? '' : String(value))

function BodyStep({ card, answers, onAnswer, onNext }: { card: BodyCard; answers: Answers; onAnswer: OnAnswer; onNext: (wait?: boolean) => void }) {
  const [height, setHeight] = useState(() => shown(measureOf(answers, ANSWER_KEYS.heightCm)))
  const [weight, setWeight] = useState(() => shown(measureOf(answers, ANSWER_KEYS.weightKg)))
  const value = bmi(answers)
  const tip = leverStatus('obesity', answers) === 'orange' ? card.fix : undefined
  const save = (key: string, text: string, parse: (text: string) => number | undefined) =>
    onAnswer('obesity', { [key]: parse(text) ?? 'unknown', [ANSWER_KEYS.bodySkip]: 'no' })
  const field = 'h-14 w-full min-w-0 rounded-xl border border-line bg-white px-4 text-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

  return (
    <>
      <Heading card={card} />
      <div className="mt-6 grid max-w-md grid-cols-2 gap-4">
        <label className="grid gap-1.5">
          <span className="text-sm text-muted">Height (cm)</span>
          <input
            inputMode="decimal"
            autoComplete="off"
            value={height}
            onChange={(e) => {
              setHeight(e.target.value)
              save(ANSWER_KEYS.heightCm, e.target.value, parseHeightCm)
            }}
            className={field}
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm text-muted">Weight (kg)</span>
          <input
            inputMode="decimal"
            autoComplete="off"
            value={weight}
            onChange={(e) => {
              setWeight(e.target.value)
              save(ANSWER_KEYS.weightKg, e.target.value, parseWeightKg)
            }}
            className={field}
          />
        </label>
      </div>
      <p className="mt-3 min-h-6 text-muted" aria-live="polite">
        {value !== null && `BMI ${value.toFixed(1)}`}
      </p>
      {tip ? (
        <Tip text={tip} onNext={() => onNext()} />
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button disabled={value === null} onClick={() => onNext()}>
            Next
          </Button>
          <Button
            variant="link"
            onClick={() => {
              setHeight('')
              setWeight('')
              onAnswer('obesity', { [ANSWER_KEYS.bodySkip]: 'yes', [ANSWER_KEYS.heightCm]: 'unknown', [ANSWER_KEYS.weightKg]: 'unknown' })
              onNext(true)
            }}
          >
            {bodySkipped(answers) ? `${SKIP_LABEL} (chosen)` : SKIP_LABEL}
          </Button>
        </div>
      )}
    </>
  )
}

export function QuestionnaireFlow({ answers, airDone, onAnswer }: { answers: Answers; airDone: boolean; onAnswer: OnAnswer }) {
  const [index, setIndex] = useState(() => firstOpenStep(answers, airDone))
  const timer = useRef<number | undefined>(undefined)
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function go(to: number) {
    window.clearTimeout(timer.current)
    setIndex(Math.max(0, Math.min(STEPS.length - 1, to)))
    top.current?.scrollIntoView({ block: 'nearest' })
  }

  /** Moves on, after a short pause on the answer when `wait`. `by` skips more than one step. */
  function onNext(wait = false, by = 1) {
    window.clearTimeout(timer.current)
    if (wait) timer.current = window.setTimeout(() => go(index + by), 280)
    else go(index + by)
  }

  const step = STEPS[index]
  return (
    <div ref={top} className="max-w-2xl scroll-mt-28">
      <div className="flex items-center gap-3 text-sm text-muted">
        <span className="tabular-nums">
          {index + 1} of {STEPS.length}
        </span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${((index + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>

      <div key={index} className="mt-8">
        {step.kind === 'air' ? (
          <PollutionCard />
        ) : step.card.kind === 'phq2' ? (
          <Phq2Step card={step.card} item={step.item ?? 'interest'} answers={answers} onAnswer={onAnswer} onNext={onNext} />
        ) : step.card.kind === 'body' ? (
          <BodyStep card={step.card} answers={answers} onAnswer={onAnswer} onNext={onNext} />
        ) : (
          <YesNoStep card={step.card} answers={answers} onAnswer={onAnswer} onNext={onNext} />
        )}
      </div>

      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
        {index > 0 && (
          <Button variant="link" onClick={() => go(index - 1)}>
            Back
          </Button>
        )}
      </div>
    </div>
  )
}
