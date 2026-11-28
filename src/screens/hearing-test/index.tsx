// Section 02, the hearing test (issue 04): a digits-in-noise test with headphones, about 2 minutes.
// Headphones check, comfortable volume, 24 triplets (8 in the hidden demo mode), then the threshold
// on a gauge and the `hearing` lever, with the doctor to see and what Alan covers.
//
// Demo mode: add ?demo to the URL, or long-press the step label at the top of the card.

import { useCallback, useState } from 'react'
import { useNavigation } from '../../navigation'
import { Button, Card, Chip, Label, NumberedItem, Screen, cx } from '../../ui'
import { useHearingCheckup } from './adapter'
import { COPY } from './copy'
import { DIN, DIN_DEMO_TRIALS } from './din'
import { HeadphonesCheck } from './HeadphonesCheck'
import { Dot } from './parts'
import { ResultPanel } from './ResultPanel'
import { hearingStatus } from './rules'
import { TripletRun } from './TripletRun'
import { useHearingAudio } from './useHearingAudio'
import { useLongPress } from './useLongPress'
import { VolumeStep } from './VolumeStep'

type Step = 'headphones' | 'volume' | 'test' | 'result'
const STEPS: readonly Step[] = ['headphones', 'volume', 'test', 'result']
const LABELS: Record<Step, string> = {
  headphones: COPY.headphones.label,
  volume: COPY.volume.label,
  test: COPY.test.label,
  result: COPY.result.label,
}

function demoInUrl(): boolean {
  try {
    return new URLSearchParams(window.location.search).has('demo')
  } catch {
    return false
  }
}

export default function HearingTestScreen() {
  const { next } = useNavigation()
  const { srt, save } = useHearingCheckup()
  // null: follow the check-up, so a saved result shows, and a reset or a new member starts over.
  const [chosen, setChosen] = useState<Step | null>(null)
  const [headphonesOk, setHeadphonesOk] = useState(false)
  const [demo, setDemo] = useState(demoInUrl)
  const [volume, setVolume] = useState(0.8)
  const [runId, setRunId] = useState(0)
  const audio = useHearingAudio(volume)

  const step: Step = chosen ?? (srt != null ? 'result' : 'headphones')
  const rounds = demo ? DIN_DEMO_TRIALS : DIN.trials
  const current = STEPS.indexOf(step)

  const toggleDemo = useLongPress(() => {
    if (step !== 'test') setDemo((d) => !d)
  })

  const passed = useCallback(() => {
    setHeadphonesOk(true)
    setChosen('volume')
  }, [])

  const finished = useCallback(
    (threshold: number) => {
      save({ srt: threshold, status: hearingStatus(threshold) })
      setChosen(null)
    },
    [save],
  )

  function startTest() {
    setRunId((id) => id + 1)
    setChosen('test')
  }

  return (
    <Screen
      id="hearing-test"
      quiet={COPY.section.quiet}
      title={COPY.section.title}
      lede={COPY.section.lede}
      footer={
        srt != null ? (
          <Button onClick={() => next('hearing-test')}>{COPY.section.next}</Button>
        ) : (
          <Button variant="link" onClick={() => next('hearing-test')}>
            {COPY.section.skip}
          </Button>
        )
      }
    >
      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:gap-20">
        <Card className="flex flex-col gap-6">
          <div className="flex min-h-8 items-center justify-between gap-3 select-none" {...toggleDemo}>
            <Label>{LABELS[step]}</Label>
            {demo && <Chip>{COPY.demo(rounds)}</Chip>}
          </div>

          {step === 'headphones' && <HeadphonesCheck audio={audio} onPassed={passed} />}
          {step === 'volume' && (
            <VolumeStep audio={audio} volume={volume} onVolume={setVolume} onStart={startTest} />
          )}
          {step === 'test' && (
            <TripletRun
              key={runId}
              audio={audio}
              trials={rounds}
              onDone={finished}
              onStop={() => setChosen('volume')}
            />
          )}
          {step === 'result' && srt != null && (
            <ResultPanel
              srt={srt}
              status={hearingStatus(srt)}
              onRetake={() => setChosen(headphonesOk ? 'volume' : 'headphones')}
            />
          )}
        </Card>

        <aside className="flex flex-col gap-10">
          {/* The steps guide the eye on a wide screen; on a phone the card already says where you are. */}
          <ol className="hidden lg:block">
            {COPY.steps.map((item, i) => (
              <NumberedItem
                key={item.title}
                n={i + 1}
                title={
                  <span className={cx('flex items-center gap-3', i > current && 'text-quiet')}>
                    {item.title}
                    {i < current && <Dot status="green" />}
                  </span>
                }
              >
                {typeof item.text === 'function' ? item.text(rounds) : item.text}
              </NumberedItem>
            ))}
          </ol>
          <div className="flex flex-col gap-3">
            <Label>{COPY.why.label}</Label>
            <p className="text-[15px] leading-relaxed font-light text-muted">{COPY.why.text}</p>
            <p className="text-sm leading-relaxed font-light text-quiet">{COPY.disclaimer}</p>
          </div>
        </aside>
      </div>
    </Screen>
  )
}
