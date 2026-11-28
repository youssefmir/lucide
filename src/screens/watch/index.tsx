// Placeholder from issue 01. Issue 03 builds this section.

import { useNavigation } from '../../navigation'
import { Button, Screen } from '../../ui'

export default function WatchScreen() {
  const { next } = useNavigation()
  return (
    <Screen
      id="watch"
      quiet="What your watch already knows."
      title="Your steps."
      lede="A year of steps from your watch, and the daily target worth aiming for."
      footer={<Button onClick={() => next('watch')}>Next</Button>}
    />
  )
}
