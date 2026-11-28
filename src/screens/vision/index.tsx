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
      lede="Tell which way the letter E points, from 1 metre away. Then see a room through a cataract, and after surgery."
      footer={<Button onClick={() => next('vision')}>Next</Button>}
    />
  )
}
