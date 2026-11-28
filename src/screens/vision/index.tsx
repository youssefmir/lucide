// Section 04, "Your vision": the tumbling E test at 1 metre, with its result and next step, beside a
// room seen through a cataract and after surgery. Sets the `vision` lever and results.visionLogMar.

import { useNavigation } from '../../navigation'
import { Button, Screen } from '../../ui'
import { CataractSimulator } from './CataractSimulator'
import { VisionTest } from './VisionTest'

export default function VisionScreen() {
  const { next } = useNavigation()
  return (
    <Screen
      id="vision"
      quiet="What your watch can't see."
      title="Your vision."
      lede="Tell which way the letter E points, from 1 metre away. Then see a room through a cataract, and after surgery."
      footer={<Button onClick={() => next('vision')}>Next</Button>}
    >
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <VisionTest />
        <CataractSimulator />
      </div>
    </Screen>
  )
}
