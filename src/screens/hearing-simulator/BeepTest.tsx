// The beep test of the hearing simulator: five tones that fade out, one tap each when the tone is
// gone. It gives a hearing age (beeps.ts), and the dinner then plays from the member's own ears.

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, Card, Label, cx } from '../../ui'
import { startFadingBeeps, type FadingBeeps } from './beepAudio'
import { TONE_FREQUENCIES, TONE_SECONDS, hearingAgeFrom, thresholdAtTap, type ToneHz } from './beeps'
import type { Sex } from './iso7029'

export interface BeepResult {
  thresholds: Record<string, number>
  hearingAge: number
  age: number
}

const hzLabel = (hz: number) => `${hz.toLocaleString('en-GB')} Hz`
const person = (sex: Sex) => (sex === 'female' ? 'woman' : 'man')

export function BeepTest({
  sex,
  defaultAge,
  result,
  onDone,
  aside,
}: {
  sex: Sex
  defaultAge: number
  result: { hearingAge: number; age: number } | null
  onDone: (result: BeepResult) => void
  /** Shown beside the result, on the right on a wide screen. */
  aside?: ReactNode
}) {
  const [age, setAge] = useState(String(result?.age ?? defaultAge))
  const [step, setStep] = useState<number | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  const tone = useRef<FadingBeeps | null>(null)
  const timer = useRef(0)
  const thresholds = useRef<Partial<Record<ToneHz, number>>>({})

  const ageNumber = Math.round(Number(age))
  const ageValid = Number.isFinite(ageNumber) && ageNumber >= 18 && ageNumber <= 90

  function clearTone() {
    window.clearTimeout(timer.current)
    tone.current?.stop()
    tone.current = null
  }

  function close() {
    clearTone()
    void ctx.current?.close().catch(() => {})
    ctx.current = null
  }

  useEffect(() => close, [])

  function play(index: number) {
    const audio = ctx.current
    if (!audio) return
    clearTone()
    setStep(index)
    tone.current = startFadingBeeps(audio, TONE_FREQUENCIES[index])
    // Nobody tapped: the tone was heard all the way down.
    timer.current = window.setTimeout(() => record(index, TONE_SECONDS), TONE_SECONDS * 1000 + 200)
  }

  function record(index: number, seconds: number) {
    thresholds.current[TONE_FREQUENCIES[index]] = thresholdAtTap(seconds)
    if (index + 1 < TONE_FREQUENCIES.length) {
      play(index + 1)
      return
    }
    close()
    setStep(null)
    const hearingAge = hearingAgeFrom(thresholds.current, sex)
    if (hearingAge === null) return
    onDone({ thresholds: { ...thresholds.current } as Record<string, number>, hearingAge, age: ageNumber })
  }

  function tap() {
    if (step === null || !tone.current) return
    record(step, tone.current.elapsed())
  }

  async function start() {
    if (!ageValid) return
    thresholds.current = {}
    ctx.current = new AudioContext()
    await ctx.current.resume()
    play(0)
  }

  function stop() {
    close()
    setStep(null)
  }

  // Space taps too, so the eyes can stay closed.
  useEffect(() => {
    if (step === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      e.preventDefault()
      tap()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (step !== null) {
    return (
      <Card className="flex flex-col items-center gap-6 py-10 text-center">
        <Label>
          Beep {step + 1} of {TONE_FREQUENCIES.length}
        </Label>
        <div className="flex gap-1.5" aria-hidden="true">
          {TONE_FREQUENCIES.map((hz, i) => (
            <span key={hz} className={cx('h-1.5 w-8 rounded-full', i < step ? 'bg-ink' : i === step ? 'bg-lever-orange' : 'bg-line')} />
          ))}
        </div>
        <p className="text-4xl font-medium tracking-[-0.04em] tabular-nums">{hzLabel(TONE_FREQUENCIES[step])}</p>
        <span className="relative grid size-24 place-items-center" aria-hidden="true">
          <span className="absolute inset-0 animate-ping rounded-full bg-ink/10" />
          <span className="size-4 rounded-full bg-ink" />
        </span>
        <button
          type="button"
          onClick={tap}
          className="h-16 w-full max-w-sm rounded-2xl bg-ink px-8 text-lg font-medium text-white transition-colors hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          I can't hear it
        </button>
        <Button variant="link" onClick={stop}>
          Stop the beeps
        </Button>
      </Card>
    )
  }

  const wide = result !== null && Boolean(aside)
  return (
    <Card className={cx('grid gap-8', wide && 'lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12')}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label className="text-ink">Your ears today</Label>
          {result ? (
            <>
              <p className="text-3xl leading-tight font-medium tracking-[-0.03em] text-balance">
                Your ears sound like a typical {person(sex)} of {result.hearingAge}.
              </p>
              <p className="max-w-2xl text-[15px] leading-relaxed font-light text-muted">
                The dinner below now plays as your own ears would hear it at the age you pick.
              </p>
            </>
          ) : (
            <>
              <p className="text-3xl leading-tight font-medium tracking-[-0.03em] text-balance">
                Measure your ears in a minute.
              </p>
              <p className="max-w-2xl text-[15px] leading-relaxed font-light text-muted">
                Five beeps, each at a different pitch. Each one gets quieter. Tap the moment it's gone.
              </p>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1.5">
            <Label>Your age</Label>
            <input
              type="number"
              inputMode="numeric"
              min={18}
              max={90}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="h-13 w-28 rounded-xl border border-line bg-white px-4 text-lg tabular-nums focus-visible:outline-2 focus-visible:outline-ink"
            />
          </label>
          <Button onClick={() => void start()} disabled={!ageValid}>
            {result ? 'Redo the beeps' : 'Start the beeps'}
          </Button>
        </div>
      </div>
      {wide && aside}
    </Card>
  )
}
