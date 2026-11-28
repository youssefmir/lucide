// Demo accounts only (Marc Dubois and Claire Moreau, whose watch data is synthetic): when the camera
// is running but finds no pulse within 10 seconds, the screen shows a simulated reading around
// 103 beats a minute, so a live pitch never stalls on stage lighting. Real members and guests are
// never shown a simulated value: they count at the wrist or type a reading from a device.
// Documented for the jury in docs/DEMO.md.

export const DEMO_BPM = 103
/** How long the camera may try before a demo account switches to the simulated reading. */
export const DEMO_AFTER_MS = 10_000
/** How long the simulated reading runs before it is saved. */
export const DEMO_READING_MS = 6_000

/** The simulated pulse at `t` seconds: 103 with a slow, small drift, as a resting pulse varies. */
export function demoBpm(t: number): number {
  return DEMO_BPM + 2.2 * Math.sin(t / 2.4) + 0.9 * Math.sin(t / 0.95 + 1)
}

/** A pulse-shaped wave over the last `seconds`: a quick rise, a slower fall and a small second bump. */
export function demoWave(t: number, bpm: number, points = 180, seconds = 6): number[] {
  const out: number[] = []
  for (let i = 0; i < points; i++) {
    const time = t - seconds + (i / (points - 1)) * seconds
    const phase = (((time * bpm) / 60) % 1 + 1) % 1
    const v = Math.exp(-((phase - 0.15) ** 2) / 0.006) + 0.35 * Math.exp(-((phase - 0.45) ** 2) / 0.01)
    out.push(Math.max(-1, Math.min(1, v * 1.6 - 0.8)))
  }
  return out
}
