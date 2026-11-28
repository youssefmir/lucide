// Placeholder from issue 01. Issue 06 builds this section.

import { useNavigation } from '../../navigation'
import { Button, Screen } from '../../ui'

export default function VisionScreen() {
  const { next } = useNavigation()
  return (
    <Screen
      id="vision"
      quiet="What your watch can't see."
      title="Your vision."
      lede="A tumbling E test at 1 metre, then the room through a cataract."
      footer={<Button onClick={() => next('vision')}>Next</Button>}
    />
  )
}
