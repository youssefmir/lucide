import { useEffect, useState } from 'react'
import { Button, Card } from '../../ui'
import { ChairCamera, type ChairCameraResult } from './ChairCamera'
import { MobilityComparison } from './MobilityComparison'

const SOURCE = 'https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-TUG-508.pdf'
const CHAIR_SOURCE = 'https://pubmed.ncbi.nlm.nih.gov/30312372/'
type Test = 'walk' | 'chair'

export function MobilityCheck({ times, onResult }: {
  times: Partial<Record<Test, number>>
  onResult: (test: Test, value: number | undefined, camera?: ChairCameraResult) => void
}) {
  const [test, setTest] = useState<Test>('walk')
  const [helperPresent, setHelperPresent] = useState(false)
  const [chairMode, setChairMode] = useState<'camera' | 'stopwatch'>('camera')
  const [startedAt, setStartedAt] = useState<number>()
  const [elapsed, setElapsed] = useState(0)
  const running = startedAt !== undefined
  const seconds = times[test]
  const camera = test === 'chair' && chairMode === 'camera'

  useEffect(() => {
    if (startedAt === undefined) return
    const tick = window.setInterval(() => setElapsed(performance.now() - startedAt), 100)
    return () => window.clearInterval(tick)
  }, [startedAt])

  function start() {
    if (!helperPresent) return
    onResult(test, undefined)
    setElapsed(0)
    setStartedAt(performance.now())
  }

  function finish() {
    if (startedAt === undefined) return
    onResult(test, Math.round((performance.now() - startedAt) / 100) / 10)
    setStartedAt(undefined)
  }

  function cancel() {
    setStartedAt(undefined)
    setElapsed(0)
  }

  return (
    <Card>
      <section id="mobility-check" aria-labelledby="mobility-title" className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <h3 id="mobility-title" className="text-xl font-medium">Mobility and leg strength</h3>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a mobility test">
            <Button variant="secondary" disabled={running} aria-pressed={test === 'walk'} onClick={() => setTest('walk')}>Timed Up and Go</Button>
            <Button variant="secondary" disabled={running} aria-pressed={test === 'chair'} onClick={() => setTest('chair')}>Five chair rises</Button>
          </div>
          <p>Ask a helper to stay beside you during the test. Clear the floor first. If you feel unsteady, skip the test and ask your GP or physiotherapist.</p>
          {test === 'walk' ? <ol className="list-decimal space-y-1 pl-5">
            <li>Sit in a sturdy chair with arms. Mark a line 3 metres away.</li>
            <li>On “Go”, stand up, walk to the line at your usual pace, turn and walk back. Use your usual walking aid.</li>
            <li>Sit back down. The helper stops the timer as soon as you are seated.</li>
          </ol> : <ol className="list-decimal space-y-1 pl-5">
            <li>Use a stable chair against the wall. Sit with your feet flat.</li>
            <li>On “Go”, stand up and sit down five times without using your arms, if you can safely do so.</li>
            <li>The timer ends when you stand fully for the fifth time. Stop if you feel unsteady or need your arms.</li>
          </ol>}
          <a className="inline-block text-sm underline underline-offset-4" href={test === 'walk' ? SOURCE : CHAIR_SOURCE}>
            {test === 'walk' ? 'Timed Up and Go instructions' : 'About the chair-rise test'}
          </a>
        </div>
        <div className="flex flex-col items-start gap-4">
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-ink"
              checked={helperPresent}
              disabled={running}
              onChange={(event) => setHelperPresent(event.currentTarget.checked)}
            />
            A helper is beside me and the path is clear
          </label>
          {test === 'chair' && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="How to time the chair rises">
              <Button variant="secondary" disabled={running} aria-pressed={camera} onClick={() => setChairMode('camera')}>Use camera</Button>
              <Button variant="secondary" disabled={running} aria-pressed={!camera} onClick={() => setChairMode('stopwatch')}>Use stopwatch</Button>
            </div>
          )}
          {camera ? (
            <ChairCamera helperPresent={helperPresent} onResult={(result) => onResult('chair', result.seconds, result)} />
          ) : running ? (
            <>
              <output role="timer" aria-live="off" className="text-3xl tabular-nums">{(elapsed / 1000).toFixed(1)} s</output>
              <div className="flex flex-wrap gap-3">
                <Button onClick={finish}>Stop timer</Button>
                <Button variant="secondary" onClick={cancel}>Cancel test</Button>
              </div>
            </>
          ) : (
            <Button disabled={!helperPresent} onClick={start}>Start timer</Button>
          )}
          {seconds !== undefined && (
            <div role="status">
              <p className="font-medium">Recorded time · {seconds.toFixed(1)} seconds</p>
              <p className="text-sm text-muted">Your time is on the checklist. Share it with your GP or physiotherapist if you have trouble walking or keeping your balance.</p>
            </div>
          )}
          {seconds !== undefined && !running && <MobilityComparison test={test} seconds={seconds} />}
        </div>
      </section>
    </Card>
  )
}
