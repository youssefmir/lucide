// Placeholder from issue 01. Issue 04 builds this section.

import { useNavigation } from '../../navigation'
import { Button, Screen } from '../../ui'

export default function HearingTestScreen() {
  const { next } = useNavigation()
  return (
    <Screen
      id="hearing-test"
      quiet="What your watch can't hear."
      title="Your hearing."
      lede="A 2-minute digits-in-noise test, with headphones."
      footer={<Button onClick={() => next('hearing-test')}>Next</Button>}
    />
  )
}
