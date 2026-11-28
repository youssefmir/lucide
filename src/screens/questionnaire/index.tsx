// Placeholder from issue 01. Issue 07 (and 08 for the air) builds this section.

import { useNavigation } from '../../navigation'
import { Button, Screen } from '../../ui'

export default function QuestionnaireScreen() {
  const { next } = useNavigation()
  return (
    <Screen
      id="questionnaire"
      quiet="One tap each."
      title="The rest."
      lede="One tap per lever, plus the air where you live."
      footer={<Button onClick={() => next('questionnaire')}>Next</Button>}
    />
  )
}
