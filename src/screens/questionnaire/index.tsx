// Section 05, the rest (issues 07 and 08): one card per lever the tests don't measure,
// answered in one tap, then the air where the member lives. Rules in ./rules.ts, copy in ./content.ts.

import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Label, Screen } from '../../ui'
import { PollutionCard } from '../pollution/PollutionCard'
import { BodyQuestion, Phq2Question, YesNoQuestion, type OnAnswer } from './cards'
import { CARDS, cardId } from './content'
import { answeredCount, isAnswered, leverStatus, QUESTIONNAIRE_LEVERS, type QuestionnaireLeverId } from './rules'

/** Brings the next card into view, if it isn't already, after a short pause on the answer. */
function scrollPast(lever: QuestionnaireLeverId) {
  const i = QUESTIONNAIRE_LEVERS.indexOf(lever)
  const next = QUESTIONNAIRE_LEVERS[i + 1] ?? 'pollution'
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.setTimeout(() => {
    document.getElementById(cardId(next))?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'nearest' })
  }, 250)
}

export default function QuestionnaireScreen() {
  const { next } = useNavigation()
  const { results, setAnswers, setStatus } = useCheckup()
  const answers = results.answers

  const onAnswer: OnAnswer = (lever, patch, advance = true) => {
    const updated = { ...answers, ...patch }
    setAnswers(patch)
    setStatus(lever, leverStatus(lever, updated))
    if (advance && !isAnswered(lever, answers) && isAnswered(lever, updated)) scrollPast(lever)
  }

  return (
    <Screen
      id="questionnaire"
      quiet="One tap each."
      title="The other factors."
      lede="Ten short questions about your health and habits, plus the air where you live. Under a minute."
      footer={
        <>
          <Button onClick={() => next('questionnaire')}>See the result</Button>
          <Label>
            {answeredCount(answers)} of {QUESTIONNAIRE_LEVERS.length} answered
          </Label>
        </>
      }
    >
      <div className="grid items-start gap-4 md:grid-cols-2">
        {CARDS.map((card, i) => {
          const props = { n: i + 1, id: cardId(card.lever), answers, onAnswer }
          if (card.kind === 'phq2') return <Phq2Question key={card.lever} card={card} {...props} />
          if (card.kind === 'body') return <BodyQuestion key={card.lever} card={card} {...props} />
          return <YesNoQuestion key={card.lever} card={card} {...props} />
        })}
        <PollutionCard n={CARDS.length + 1} id={cardId('pollution')} className="md:col-span-2" />
      </div>
    </Screen>
  )
}
