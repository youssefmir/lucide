// Section 05, the rest (issues 07 and 08): the levers the tests don't measure, one question per
// screen, then the air where the member lives. Rules in ./rules.ts, copy in ./content.ts, the flow in
// ./flow.tsx.

import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Label, Screen } from '../../ui'
import { QuestionnaireFlow, type OnAnswer } from './flow'
import { answeredCount, leverStatus, QUESTIONNAIRE_LEVERS } from './rules'

export default function QuestionnaireScreen() {
  const { next } = useNavigation()
  const { results, statuses, setAnswers, setStatus } = useCheckup()
  const answers = results.answers

  const onAnswer: OnAnswer = (lever, patch) => {
    setAnswers(patch)
    setStatus(lever, leverStatus(lever, { ...answers, ...patch }))
  }

  return (
    <Screen
      id="questionnaire"
      quiet="One tap each."
      title="The other factors."
      lede="Ten short questions, one at a time, then the air where you live."
      footer={
        <>
          <Button onClick={() => next('questionnaire')}>See the result</Button>
          <Label>
            {answeredCount(answers)} of {QUESTIONNAIRE_LEVERS.length} answered
          </Label>
        </>
      }
    >
      <QuestionnaireFlow answers={answers} airDone={results.pm25Mean !== undefined || statuses.pollution !== 'unknown'} onAnswer={onAnswer} />
    </Screen>
  )
}
