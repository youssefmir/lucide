// How the room looks through a cataract: blurred, tinted yellow-brown, with less contrast and a glare
// halo around bright things. Everything is a CSS filter, which the browser runs on the GPU, so the
// webcam keeps its frame rate. An illustration, not a medical simulation.
//
// Three layers, from the bottom up:
// - the picture itself, blurred, desaturated, tinted and flattened;
// - a "bloom" copy of the same picture: only its bright parts survive the contrast boost, then they
//   are blurred wide and added on top (screen blend), which makes halos around lamps and windows;
// - a warm veil over everything, the milky look of scattered light.

export interface Look {
  /** CSS filter of the picture. */
  base: string
  /** CSS filter of the bloom copy, and its opacity. */
  bloom: string
  bloomOpacity: number
  /** Opacity of the warm veil. */
  veilOpacity: number
}

export interface Severity {
  blurPx: number
  /** 0 to 1: how yellow-brown. */
  tint: number
  /** Below 1: flatter. */
  contrast: number
  /** 0 to 1: how strong the glare halo. */
  glare: number
}

export const CATARACT: Severity = { blurPx: 2.4, tint: 0.55, contrast: 0.72, glare: 0.6 }
const CLEAR: Severity = { blurPx: 0, tint: 0, contrast: 1, glare: 0 }
/** The furthest stage the simulator shows. */
const ADVANCED: Severity = { blurPx: 4, tint: 0.9, contrast: 0.58, glare: 0.9 }

/** The three stages the member can pick, as a share of the advanced look. */
export const STAGES = [
  { id: 'early', label: 'Early', level: 0.35 },
  { id: 'moderate', label: 'Moderate', level: 0.6 },
  { id: 'advanced', label: 'Advanced', level: 1 },
] as const

export type StageId = (typeof STAGES)[number]['id']

/** The cataract at a level from 0 (clear) to 1 (advanced), every setting in proportion. */
export function severityAt(level: number): Severity {
  const t = Math.min(1, Math.max(0, level))
  const mix = (a: number, b: number) => round(a + (b - a) * t)
  return {
    blurPx: mix(CLEAR.blurPx, ADVANCED.blurPx),
    tint: mix(CLEAR.tint, ADVANCED.tint),
    contrast: mix(CLEAR.contrast, ADVANCED.contrast),
    glare: mix(CLEAR.glare, ADVANCED.glare),
  }
}

/** Slow, then fast, then slow: the pace of the sweep that removes the cataract. */
export function easeInOut(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2
}

/**
 * Keeps only the highlights for the bloom: brightness(0.55) then contrast(12) sends every channel
 * below about 0.85 to black and the brightest ones to white, so lamps and windows glow and a pale
 * wall does not.
 */
const HIGHLIGHTS = 'brightness(0.55) contrast(12)'

/**
 * The CSS for one severity. The same filter functions, in the same order, whatever the severity, so
 * that the browser can animate from one look to the other.
 */
export function lookFor(s: Severity): Look {
  const brightness = 1 + (1 - s.contrast) * 0.2
  const saturate = 1 - s.tint * 0.4
  return {
    base: `blur(${s.blurPx}px) saturate(${round(saturate)}) sepia(${round(s.tint)}) contrast(${round(s.contrast)}) brightness(${round(brightness)})`,
    bloom: `${HIGHLIGHTS} blur(${round(s.blurPx * 6)}px) sepia(${round(s.tint * 0.7)})`,
    bloomOpacity: round(s.glare),
    veilOpacity: round(s.glare * 0.4),
  }
}

/** The room with a cataract, or after surgery (no filter at all). */
export const look = (afterSurgery: boolean): Look => lookFor(afterSurgery ? CLEAR : CATARACT)

const round = (n: number) => Math.round(n * 100) / 100
