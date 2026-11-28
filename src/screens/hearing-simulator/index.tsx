// Placeholder from issue 01. Issue 05 builds this section.

import { useNavigation } from '../../navigation'
import { Button, Screen } from '../../ui'

export default function HearingSimulatorScreen() {
  const { next } = useNavigation()
  return (
    <Screen
      id="hearing-simulator"
      quiet="A dinner at 70."
      title="Hear your future."
      lede="The same dinner as you would hear it at 70, then with hearing aids."
      footer={<Button onClick={() => next('hearing-simulator')}>Next</Button>}
    />
  )
}
