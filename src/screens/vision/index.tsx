// Section 04, "Your vision": the tumbling E test at 1 metre, with its result and next step, then a
// room seen through a cataract, full width: the demo's camera moment. Sets the `vision` lever and
// results.visionLogMar.

import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Card, Label, Screen } from '../../ui'
import { AlanLinks, ALAN_MAP, ALAN_VISION } from '../../ui/alan'
import { CataractSimulator } from './CataractSimulator'
import { VisionTest } from './VisionTest'

export default function VisionScreen() {
  const { next } = useNavigation()
  const { results, setAnswers } = useCheckup()
  return (
    <Screen
      id="vision"
      quiet="Something glasses can fix."
      title="Your vision."
      lede="Tell which way the letter E points, from 1 metre away. Then see a room through a cataract, and after surgery."
      footer={<Button onClick={() => next('vision')}>Next</Button>}
    >
      <VisionTest />
      <CataractSimulator />
      <Card className="space-y-3">
        <Label className="text-ink">Already checked with Alan?</Label>
        <p>Alan has its own acuity check in the app. Bring its result to your eye appointment.</p>
        <AlanLinks guide={ALAN_VISION} label="About the Alan vision check" />
        <label className="flex min-h-10 cursor-pointer items-center gap-3">
          <input
            type="checkbox" className="size-5 accent-ink"
            checked={results.answers.alan_vision_review === 'yes'}
            onChange={(event) => setAnswers({ alan_vision_review: event.currentTarget.checked ? 'yes' : 'no' })}
          />
          My Alan vision check suggested an eye appointment
        </label>
        {results.answers.alan_vision_review === 'yes' && (
          <div className="space-y-2 border-t border-line pt-3">
            <p role="status">Book an eye appointment and bring the result from your Alan check.</p>
            <AlanLinks guide={ALAN_MAP} label="Find out about Alan Map" />
          </div>
        )}
      </Card>
    </Screen>
  )
}
