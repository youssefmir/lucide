import { useEffect, useState } from 'react'
import { Button, Card } from '../../ui'

const SOURCE = 'https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-TUG-508.pdf'

export function MobilityCheck({ seconds, onResult }: {
  seconds: number | undefined
  onResult: (value: number | undefined) => void
}) {
  const [helperPresent, setHelperPresent] = useState(false)
  const [startedAt, setStartedAt] = useState<number>()
  const [elapsed, setElapsed] = useState(0)
  const running = startedAt !== undefined

  useEffect(() => {
    if (startedAt === undefined) return
    const tick = window.setInterval(() => setElapsed(performance.now() - startedAt), 100)
    return () => window.clearInterval(tick)
  }, [startedAt])

  function start() {
    if (!helperPresent) return
    onResult(undefined)
    setElapsed(0)
    setStartedAt(performance.now())
  }

  function finish() {
    if (startedAt === undefined) return
    onResult(Math.round((performance.now() - startedAt) / 100) / 10)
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
          <h3 id="mobility-title" className="text-xl font-medium">Timed Up and Go</h3>
          <p>Ask a helper to stay beside you and run the timer. Clear the floor first. If you feel unsteady, skip the test and ask your GP or physiotherapist.</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Sit in a sturdy chair with arms. Mark a line 3 metres away.</li>
            <li>On “Go”, stand up, walk to the line at your usual pace, turn and walk back. Use your usual walking aid.</li>
            <li>Sit back down. The helper stops the timer as soon as you are seated.</li>
          </ol>
          <a className="inline-block text-sm underline underline-offset-4" href={SOURCE}>Timed Up and Go instructions</a>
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
          {running ? (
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
        </div>
      </section>
    </Card>
  )
}
