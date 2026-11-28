// The three kinds of questionnaire card: one tap (Yes, No, I don't know), the PHQ-2, and
// height and weight. Each card reads its answers and reports changes; the section saves them.

import { useId, useState, type ReactNode } from 'react'
import { getLever, type LeverStatus } from '../../levers'
import { Card, Chip, Label, StatusDot, cx } from '../../ui'
import { CHOICES, PHQ2_OPTIONS, SKIP_LABEL, shareSentence, statusWord, type BodyCard, type Phq2Card, type YesNoCard } from './content'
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

/** Saves part of the answers. `advance` asks the section to scroll to the next card once this one is answered. */
export type OnAnswer = (lever: QuestionnaireLeverId, patch: Answers, advance?: boolean) => void

interface CardProps<C> {
  card: C
  n: number
  id: string
  answers: Answers
  onAnswer: OnAnswer
}

export function ChoicePill({
  selected,
  onClick,
  children,
  className,
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        'min-h-12 rounded-full border px-5 py-2 text-[15px] leading-tight transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
        selected ? 'border-ink bg-ink text-white' : 'border-line bg-pill hover:border-ink',
        className,
      )}
    >
      {children}
    </button>
  )
}

function StatusChip({ status, lever }: { status: LeverStatus; lever: QuestionnaireLeverId }) {
  return (
    <span className="shrink-0">
      <Chip>
        <span className="flex items-center gap-2 whitespace-nowrap">
          <StatusDot status={status} />
          {statusWord(status, lever)}
        </span>
      </Chip>
    </span>
  )
}

/** The frame every card shares: number and label, status, question, share and why, then the answers. */
function LeverCard({
  id,
  n,
  lever,
  answers,
  question,
  questionId,
  note,
  linkedTo,
  why,
  hint,
  children,
}: {
  id: string
  n: number
  lever: QuestionnaireLeverId
  answers: Answers
  question: string
  questionId: string
  note?: string
  linkedTo: string
  why: string
  hint?: string
  children: ReactNode
}) {
  const answered = isAnswered(lever, answers)
  return (
    <div id={id} className="scroll-mt-28">
      <Card className="flex h-full flex-col gap-5">
        <div className="flex min-h-8 items-start justify-between gap-4">
          <Label className="pt-1">
            {String(n).padStart(2, '0')} / {getLever(lever).label}
          </Label>
          {answered && <StatusChip status={leverStatus(lever, answers)} lever={lever} />}
        </div>
        <div className="flex flex-col gap-2">
          <h3 id={questionId} className="text-xl leading-snug font-medium tracking-[-0.02em] text-balance">
            {question}
          </h3>
          {note && <p className="text-[15px] text-muted">{note}</p>}
          <p className="text-[15px] leading-relaxed font-light text-muted">
            {shareSentence(lever, linkedTo)} {why}
          </p>
        </div>
        {children}
        {hint && (
          <p role="status" className="rounded-2xl border border-line bg-pill px-4 py-3 text-[15px] leading-relaxed">
            {hint}
          </p>
        )}
      </Card>
    </div>
  )
}

export function YesNoQuestion({ card, n, id, answers, onAnswer }: CardProps<YesNoCard>) {
  const questionId = useId()
  const choice = choiceOf(answers, card.lever)
  const status = leverStatus(card.lever, answers)
  const hint = choice === 'unknown' ? card.unknownHint : status === 'orange' ? card.fix : undefined
  return (
    <LeverCard {...card} id={id} n={n} answers={answers} questionId={questionId} hint={hint}>
      <div role="group" aria-labelledby={questionId} className="flex flex-wrap gap-2">
        {CHOICES.map(({ value, label }) => (
          <ChoicePill key={value} selected={choice === value} onClick={() => onAnswer(card.lever, { [card.lever]: value })}>
            {label}
          </ChoicePill>
        ))}
      </div>
    </LeverCard>
  )
}

export function Phq2Question({ card, n, id, answers, onAnswer }: CardProps<Phq2Card>) {
  const questionId = useId()
  const skipped = phq2Skipped(answers)
  const keys = { interest: ANSWER_KEYS.phq2Interest, down: ANSWER_KEYS.phq2Down }
  const hint = leverStatus('depression', answers) === 'orange' ? card.fix : undefined
  return (
    <LeverCard {...card} id={id} n={n} answers={answers} questionId={questionId} hint={hint}>
      <div className="flex flex-col gap-5">
        {card.items.map((item) => {
          const itemId = `${questionId}-${item.key}`
          const value = skipped ? undefined : phq2Item(answers, keys[item.key])
          return (
            <div key={item.key} className="flex flex-col gap-2.5">
              <p id={itemId} className="text-base">
                {item.text}
              </p>
              <div role="group" aria-labelledby={`${questionId} ${itemId}`} className="grid grid-cols-2 gap-2">
                {PHQ2_OPTIONS.map((option) => (
                  <ChoicePill
                    key={option.value}
                    selected={value === option.value}
                    onClick={() =>
                      onAnswer('depression', { [keys[item.key]]: option.value, [ANSWER_KEYS.phq2Skip]: 'no' })
                    }
                    className="px-3"
                  >
                    {option.label}
                  </ChoicePill>
                ))}
              </div>
            </div>
          )
        })}
        <div>
          <ChoicePill selected={skipped} onClick={() => onAnswer('depression', { [ANSWER_KEYS.phq2Skip]: 'yes' })}>
            {SKIP_LABEL}
          </ChoicePill>
        </div>
      </div>
    </LeverCard>
  )
}

function shown(value: number | undefined): string {
  return value === undefined ? '' : String(value)
}

export function BodyQuestion({ card, n, id, answers, onAnswer }: CardProps<BodyCard>) {
  const questionId = useId()
  const skipped = bodySkipped(answers)
  const [height, setHeight] = useState(() => shown(measureOf(answers, ANSWER_KEYS.heightCm)))
  const [weight, setWeight] = useState(() => shown(measureOf(answers, ANSWER_KEYS.weightKg)))
  const value = bmi(answers)
  const hint = leverStatus('obesity', answers) === 'orange' ? card.fix : undefined

  // Typing never scrolls the page away: only "I'd rather not say" moves on to the next card.
  const save = (key: string, text: string, parse: (text: string) => number | undefined) =>
    onAnswer('obesity', { [key]: parse(text) ?? 'unknown', [ANSWER_KEYS.bodySkip]: 'no' }, false)

  const field = 'h-12 w-full min-w-0 rounded-full border border-line bg-pill px-5 text-base placeholder:text-quiet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

  return (
    <LeverCard {...card} id={id} n={n} answers={answers} questionId={questionId} hint={hint}>
      <div role="group" aria-labelledby={questionId} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-2">
            <Label>Height, cm</Label>
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="175"
              value={height}
              onChange={(e) => {
                setHeight(e.target.value)
                save(ANSWER_KEYS.heightCm, e.target.value, parseHeightCm)
              }}
              className={field}
            />
          </label>
          <label className="flex flex-col gap-2">
            <Label>Weight, kg</Label>
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="72"
              value={weight}
              onChange={(e) => {
                setWeight(e.target.value)
                save(ANSWER_KEYS.weightKg, e.target.value, parseWeightKg)
              }}
              className={field}
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ChoicePill
            selected={skipped}
            onClick={() => {
              setHeight('')
              setWeight('')
              onAnswer('obesity', {
                [ANSWER_KEYS.bodySkip]: 'yes',
                [ANSWER_KEYS.heightCm]: 'unknown',
                [ANSWER_KEYS.weightKg]: 'unknown',
              })
            }}
          >
            {SKIP_LABEL}
          </ChoicePill>
          {value !== null && (
            <p className="text-[15px]" aria-live="polite">
              Your BMI: <span className="font-medium">{value.toFixed(1)}</span>
            </p>
          )}
        </div>
      </div>
    </LeverCard>
  )
}
