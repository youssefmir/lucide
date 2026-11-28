// The sound of the beep test: a sine tone in short beeps that fade out (beeps.ts holds the numbers).
// Every beep is scheduled up front on the AudioContext clock, with short ramps so it never clicks.

import { FLOOR_DBFS, PULSE_ON_S, PULSE_PERIOD_S, TONE_SECONDS, levelAt } from './beeps'

const RAMP_S = 0.015

export interface FadingBeeps {
  /** Seconds since the first beep. */
  elapsed: () => number
  /** Stops the tone at once. */
  stop: () => void
}

export function startFadingBeeps(ctx: AudioContext, hz: number): FadingBeeps {
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.value = hz
  const gain = ctx.createGain()
  gain.gain.value = 0
  osc.connect(gain)
  gain.connect(ctx.destination)

  const t0 = ctx.currentTime + 0.05
  for (let t = 0; t < TONE_SECONDS; t += PULSE_PERIOD_S) {
    const level = levelAt(t)
    if (level <= FLOOR_DBFS) break
    const amplitude = 10 ** (level / 20)
    const at = t0 + t
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(amplitude, at + RAMP_S)
    gain.gain.setValueAtTime(amplitude, at + PULSE_ON_S - RAMP_S)
    gain.gain.linearRampToValueAtTime(0, at + PULSE_ON_S)
  }
  osc.start(t0)
  osc.stop(t0 + TONE_SECONDS + 0.1)

  let stopped = false
  return {
    elapsed: () => Math.max(0, ctx.currentTime - t0),
    stop() {
      if (stopped) return
      stopped = true
      gain.gain.cancelScheduledValues(ctx.currentTime)
      gain.gain.setValueAtTime(0, ctx.currentTime)
      try {
        osc.stop()
      } catch {
        // Already stopped on its own.
      }
      osc.disconnect()
      gain.disconnect()
    },
  }
}
