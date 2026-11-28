// Placeholder from issue 01. Issue 07 (and 08 for the air) builds this section.

import { useNavigation } from '../../navigation'
import { Button, Screen } from '../../ui'

export default function QuestionnaireScreen() {
  const { next } = useNavigation()
  return (
    <Screen
      id="questionnaire"
      quiet="One tap each."
      title="The other factors."
      lede="Ten short questions about your health and habits, plus the air where you live. Under a minute."
      footer={<Button onClick={() => next('questionnaire')}>Next</Button>}
    />
  )
}
