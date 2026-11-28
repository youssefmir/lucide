// The tumbling E test at 1 metre. Answers come from the arrow keys or from the big arrows on screen:
// in the demo, the presenter taps the direction the judge calls out.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, cx, Label } from '../../ui'
import { formatTenths, LETTERS_PER_LINE, type Direction } from './acuity'
import { answer, lettersShown, outcome, startRun, testLines, type Outcome } from './run'
import { TumblingE } from './TumblingE'

const KEYS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
}

const TURN: Record<Direction, number> = { up: 0, right: 90, down: 180, left: 270 }

const padButton =
  'grid size-20 place-items-center rounded-full border border-line bg-pill transition-colors hover:border-ink active:bg-panel disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink'

export function AcuityTest({
  devicePxPerMm,
  onDone,
  onRestart,
}: {
  /** Device pixels per mm on this screen: the card scale times the device pixel ratio. */
  devicePxPerMm: number
  onDone: (result: Outcome) => void
  onRestart: () => void
}) {
  const lines = useMemo(() => testLines(devicePxPerMm), [devicePxPerMm])
  const [run, setRun] = useState(() => startRun())
  const give = useCallback((d: Direction | null) => setRun((r) => answer(r, d, lines.length)), [lines.length])

  const reported = useRef(false)
  useEffect(() => {
    if (!run.done || reported.current) return
    reported.current = true
    onDone(outcome(lines, run))
  }, [run, lines, onDone])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = KEYS[e.key]
      if (!d || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      e.preventDefault()
      give(d)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [give])

  const line = lines[run.line]
  if (!line) return null
  const shown = lettersShown(run)

  const pad = (d: Direction, label: string, place: string) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => give(d)}
      disabled={run.done}
      className={cx(padButton, place)}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-8"
        style={{ transform: `rotate(${TURN[d]}deg)` }}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 19V5M6 11l6-6 6 6" />
      </svg>
    </button>
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-baseline justify-between gap-4">
        <Label>
          Line {run.line + 1} of {lines.length}
        </Label>
        <Label>This line: {formatTenths(line.logMAR)}</Label>
      </div>

      <div
        role="img"
        aria-label="Tumbling E"
        className="grid h-56 place-items-center rounded-[16px] border border-line bg-white"
      >
        <TumblingE unit={line.unit} direction={run.letter} />
      </div>

      <div className="flex justify-center gap-2" aria-label={`Letter ${shown + 1} of ${LETTERS_PER_LINE}`}>
        {Array.from({ length: LETTERS_PER_LINE }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={cx('size-2 rounded-full', i < shown ? 'bg-ink' : i === shown ? 'bg-quiet' : 'bg-line')}
          />
        ))}
      </div>

      <p className="text-center text-xl font-medium tracking-[-0.02em]">Which way does the E point?</p>

      <div className="mx-auto grid grid-cols-3 grid-rows-3 gap-3" role="group" aria-label="Answer">
        {pad('up', 'Up', 'col-start-2 row-start-1')}
        {pad('left', 'Left', 'col-start-1 row-start-2')}
        <button
          type="button"
          onClick={() => give(null)}
          disabled={run.done}
          className={cx(padButton, 'col-start-2 row-start-2 px-2 text-sm leading-tight font-light text-muted')}
        >
          Can&apos;t see it
        </button>
        {pad('right', 'Right', 'col-start-3 row-start-2')}
        {pad('down', 'Down', 'col-start-2 row-start-3')}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-light text-muted">Arrow keys work too. If you&apos;re not sure, guess.</span>
        <Button variant="link" onClick={onRestart}>
          Start over
        </Button>
      </div>
    </div>
  )
}
