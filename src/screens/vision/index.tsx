// Section 04, "Your vision", in three steps: the tumbling E test at 1 metre, with its result and next
// step; a room seen through a cataract, the demo's camera moment; then the Alan vision check. Sets the
// `vision` lever and results.visionLogMar.

import { useState } from 'react'
import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Screen } from '../../ui'
import { AlanLinks, ALAN_MAP, ALAN_VISION } from '../../ui/alan'
import { StepNav } from '../../ui/StepNav'
import { CataractSimulator } from './CataractSimulator'
import { VisionTest } from './VisionTest'

type Step = 'test' | 'cataract' | 'alan'
const STEPS: { id: Step; name: string }[] = [
  { id: 'test', name: 'The E test' },
  { id: 'cataract', name: 'Through a cataract' },
  { id: 'alan', name: 'Your Alan check' },
]

export default function VisionScreen() {
  const { next } = useNavigation()
  const { results, setAnswers } = useCheckup()
  const [step, setStepState] = useState<Step>('test')
  const setStep = (id: Step) => {
    setStepState(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <Screen
      id="vision"
      quiet="Something glasses can fix."
      title="Your vision."
      lede="Tell which way the letter E points, from 1 metre away. Then see a room through a cataract, and after surgery."
      footer={<Button onClick={() => next('vision')}>Done</Button>}
    >
      <StepNav label="Steps of the vision check" steps={STEPS} current={step} onSelect={setStep} />

      {step === 'test' && (
        <div className="mt-4 grid gap-6">
          <VisionTest />
          {results.visionLogMar !== undefined && (
            <Button className="justify-self-start" onClick={() => setStep('cataract')}>
              See a room through a cataract
            </Button>
          )}
        </div>
      )}

      {step === 'cataract' && (
        <div className="mt-4 grid gap-6">
          <CataractSimulator />
          <Button className="justify-self-start" onClick={() => setStep('alan')}>
            Already checked with Alan?
          </Button>
        </div>
      )}

      {step === 'alan' && (
        <div className="mt-4 grid max-w-2xl gap-5">
          <h2 className="text-2xl font-medium tracking-[-0.03em]">Already checked with Alan?</h2>
          <p className="text-lg">Alan has its own acuity check in the app. Bring its result to your eye appointment.</p>
          <AlanLinks guide={ALAN_VISION} label="About the Alan vision check" />
          <label className="flex min-h-10 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="size-5 accent-ink"
              checked={results.answers.alan_vision_review === 'yes'}
              onChange={(event) => setAnswers({ alan_vision_review: event.currentTarget.checked ? 'yes' : 'no' })}
            />
            My Alan vision check suggested an eye appointment
          </label>
          {results.answers.alan_vision_review === 'yes' && (
            <div className="space-y-2 border-t border-line pt-4">
              <p role="status">Book an eye appointment and bring the result from your Alan check.</p>
              <AlanLinks guide={ALAN_MAP} label="Find out about Alan Map" />
            </div>
          )}
        </div>
      )}
    </Screen>
  )
}
