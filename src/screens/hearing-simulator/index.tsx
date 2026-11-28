// Placeholder from issue 01. Issue 05 builds this section.

import { useNavigation } from '../../navigation'
import { Button, Screen } from '../../ui'

export default function HearingSimulatorScreen() {
  const { next } = useNavigation()
  return (
    <Screen
      id="hearing-simulator"
      quiet="Dinner, at 70."
      title="Hear what you would miss."
      lede="Listen to a restaurant conversation as you could hear it at 70, then with hearing aids."
      footer={<Button onClick={() => next('hearing-simulator')}>Next</Button>}
    />
  )
}
