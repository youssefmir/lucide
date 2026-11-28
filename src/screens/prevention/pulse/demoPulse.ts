// Demo accounts only (Marc Dubois and Claire Moreau, whose watch data is synthetic): when the camera
// is running but finds no pulse within 10 seconds, the screen shows a simulated reading around a
// value drawn between 88 and 96 beats a minute, so a live pitch never stalls on stage lighting. Real members and guests are
// never shown a simulated value: they count at the wrist or type a reading from a device.
// Documented for the jury in docs/DEMO.md.

export const DEMO_BPM = 92
/** Each simulated reading draws its own centre, between 88 and 96. */
export function drawDemoBpm(random = Math.random): number {
  return Math.round(88 + random() * 8)
}
/** How long the camera may try before a demo account switches to the simulated reading. */
export const DEMO_AFTER_MS = 10_000
/** How long the simulated reading runs before it is saved. */
export const DEMO_READING_MS = 6_000

/** Per-reading phases, so two readings never vary the same way. */
export function drawPhases(random = Math.random): [number, number, number] {
  return [random() * 6.28, random() * 6.28, random() * 6.28]
}

/**
 * The simulated pulse at `t` seconds around `centre`, varying as a resting pulse does: up and down
 * with each breath (about 15 breaths a minute, 1 to 2 beats), a slower drift of a beat or two, and a
 * little beat-to-beat noise.
 */
export function demoBpm(t: number, centre = DEMO_BPM, phases: [number, number, number] = [0, 1, 2]): number {
  const breathing = 1.6 * Math.sin(2 * Math.PI * 0.25 * t + phases[0])
  const drift = 1.4 * Math.sin(t / 3.7 + phases[1])
  const noise = 0.6 * Math.sin(t * 2.9 + phases[2]) * Math.sin(t * 1.7)
  return centre + breathing + drift + noise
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
