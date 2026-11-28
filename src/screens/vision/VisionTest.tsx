// The E test card: bank-card calibration, 1 metre away, the tumbling E, then the result.
// Writes results.visionLogMar and the `vision` lever into the check-up.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { getLever } from '../../levers'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Card, Label, NumberedItem } from '../../ui'
import { AcuityTest } from './AcuityTest'
import { CardCalibration } from './CardCalibration'
import { visionStatus } from './rules'
import type { Outcome } from './run'
import { savedScale } from './screen'
import { VisionResult } from './VisionResult'

type Step = 'intro' | 'calibrate' | 'distance' | 'test' | 'result'

interface Calibration {
  cssPxPerMm: number
  /** The device pixel ratio when the card was matched: a zoom since then calls for a new match. */
  ratio: number
}

const pixelRatio = () => (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1)

/** The fixed top bar covers about this much of the page (the scroll padding of index.css: 6rem). */
const TOP_BAR_PX = 96

const STEP_LABELS: Record<Step, string> = {
  intro: '',
  calibrate: 'Step 1 of 3',
  distance: 'Step 2 of 3',
  test: 'Step 3 of 3',
  result: 'Your result',
}

export function VisionTest() {
  const { results, setResults, setStatus } = useCheckup()
  const logMAR = results.visionLogMar
  const [step, setStep] = useState<Step>(() => (logMAR === undefined ? 'intro' : 'result'))
  const [calibration, setCalibration] = useState<Calibration | null>(() => {
    const s = savedScale()
    return s ? { cssPxPerMm: s, ratio: pixelRatio() } : null
  })
  const [attempt, setAttempt] = useState(0)
  const calibrated = calibration !== null && calibration.ratio === pixelRatio()

  const finish = useCallback(
    (outcome: Outcome) => {
      setResults({ visionLogMar: outcome.logMAR })
      setStatus('vision', visionStatus(outcome.logMAR))
      setStep('result')
    },
    [setResults, setStatus],
  )

  const again = () => {
    setAttempt((a) => a + 1)
    setStep(calibrated ? 'distance' : 'calibrate')
  }

  // A reset of the check-up clears the result: back to the start.
  const current: Step = step === 'result' && logMAR === undefined ? 'intro' : step

  // Each step starts at the top of the card: bring it back into view if it scrolled past the top bar.
  const card = useRef<HTMLDivElement>(null)
  const shown = useRef(current)
  useEffect(() => {
    if (shown.current === current) return
    shown.current = current
    const el = card.current
    if (el && el.getBoundingClientRect().top < TOP_BAR_PX) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [current])

  let body: ReactNode
  if (current === 'calibrate') {
    body = (
      <>
        <Title>Size the screen with a bank card.</Title>
        <Text>
          Hold a bank card upright on the screen, over the outline. Make the outline bigger or smaller until it matches
          the card&apos;s edges. Any card of that size works.
        </Text>
        <CardCalibration
          initial={calibration?.cssPxPerMm ?? null}
          onDone={(cssPxPerMm) => {
            setCalibration({ cssPxPerMm, ratio: pixelRatio() })
            setStep('distance')
          }}
        />
      </>
    )
  } else if (current === 'distance') {
    body = (
      <>
        <Title>Stand 1 metre from the screen.</Title>
        <ol>
          <NumberedItem n={1} title="Measure 1 metre if you can.">
            The letters are sized for that distance.
          </NumberedItem>
          <NumberedItem n={2} title="Keep both eyes open.">
            Wear your usual glasses or lenses for distance, if you have some.
          </NumberedItem>
          <NumberedItem n={3} title="Say which way each E points.">
            A helper taps the arrow, or you press the arrow keys.
          </NumberedItem>
        </ol>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button onClick={() => setStep(calibrated ? 'test' : 'calibrate')}>Show the letters</Button>
          <Button variant="link" onClick={() => setStep('calibrate')}>
            Size the screen again
          </Button>
        </div>
      </>
    )
  } else if (current === 'test' && calibration) {
    body = (
      <AcuityTest
        key={attempt}
        devicePxPerMm={calibration.cssPxPerMm * pixelRatio()}
        onDone={finish}
        onRestart={() => {
          setAttempt((a) => a + 1)
          setStep('distance')
        }}
      />
    )
  } else if (current === 'result' && logMAR !== undefined) {
    body = <VisionResult logMAR={logMAR} status={visionStatus(logMAR)} onRetake={again} />
  } else {
    body = (
      <>
        <Title>Find out if it&apos;s time for an eye exam.</Title>
        {/* Lancet Commission 2024, table 1 (docs/FACTS.md, section 1). */}
        <Text>{getLever('vision').share.toFixed(1)}&nbsp;% of dementia cases are linked to untreated vision loss.</Text>
        <ol>
          <NumberedItem n={1} title="Size the screen with a bank card.">
            {calibrated ? 'Already done for this screen.' : undefined}
          </NumberedItem>
          <NumberedItem n={2} title="Stand 1 metre back." />
          <NumberedItem n={3} title="Say which way each E points." />
        </ol>
        <div>
          <Button onClick={again}>Start the vision test</Button>
        </div>
      </>
    )
  }

  return (
    <div ref={card}>
      <Card className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <Label className="text-ink">The E test</Label>
          {STEP_LABELS[current] && <Label>{STEP_LABELS[current]}</Label>}
        </div>
        {body}
      </Card>
    </div>
  )
}

function Title({ children }: { children: ReactNode }) {
  return <h3 className="text-3xl leading-tight font-medium tracking-[-0.03em] text-balance">{children}</h3>
}

function Text({ children }: { children: ReactNode }) {
  return <p className="text-lg leading-relaxed font-light text-muted">{children}</p>
}
