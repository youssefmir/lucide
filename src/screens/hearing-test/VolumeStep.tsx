import { useEffect, useRef, useState } from 'react'
import { Button, Label } from '../../ui'
import type { HearingAudio } from './audio'
import { COPY } from './copy'
import { DIN, triplet } from './din'
import { Alert, StepTitle } from './parts'

/** A sample triplet at the starting ratio, and an overall volume, before the test begins. */
export function VolumeStep({
  audio,
  volume,
  onVolume,
  onStart,
}: {
  audio: () => HearingAudio
  volume: number
  onVolume: (volume: number) => void
  onStart: () => void
}) {
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const playback = useRef<AbortController | null>(null)

  useEffect(() => () => playback.current?.abort(), [])

  async function sample() {
    playback.current?.abort()
    const controller = new AbortController()
    playback.current = controller
    setError(null)
    setPlaying(true)
    try {
      await audio().playTriplet(triplet(), DIN.startSnr, { signal: controller.signal })
    } catch {
      if (!controller.signal.aborted) setError(COPY.soundFailed)
    } finally {
      if (playback.current === controller) setPlaying(false)
    }
  }

  function start() {
    playback.current?.abort()
    onStart()
  }

  return (
    <div className="flex flex-col gap-6">
      <StepTitle title={COPY.volume.title}>{COPY.volume.text}</StepTitle>
      <Button variant="secondary" className="self-start" disabled={playing} onClick={() => void sample()}>
        {playing ? COPY.volume.playing : COPY.volume.play}
      </Button>
      <label className="flex flex-col gap-3">
        <Label>{COPY.volume.slider}</Label>
        <input
          type="range"
          min={0.2}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => onVolume(Number(e.target.value))}
          className="h-11 w-full cursor-pointer accent-ink"
        />
      </label>
      {error && <Alert>{error}</Alert>}
      <Button className="self-start" onClick={start}>
        {COPY.volume.start}
      </Button>
    </div>
  )
}
