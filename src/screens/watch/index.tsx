// Placeholder from issue 01. Issue 03 builds this section.

import { useNavigation } from '../../navigation'
import { Button, Screen } from '../../ui'

export default function WatchScreen() {
  const { next } = useNavigation()
  return (
    <Screen
      id="watch"
      quiet="What your watch knows."
      title="Your steps."
      lede="Your steps over 2025, read from your watch."
      footer={<Button onClick={() => next('watch')}>Next</Button>}
    />
  )
}
