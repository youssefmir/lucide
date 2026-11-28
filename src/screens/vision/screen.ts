// How big a millimetre is on this screen. Web pages cannot read the physical size of a screen, so the
// person matches a bank card (ISO/IEC 7810 ID-1: 85.60 x 53.98 mm, docs/FACTS.md, section 8c) once;
// the scale is kept for this screen and asked again when the screen or the zoom changes.
//
// Copied from Pulsar (https://github.com/4woken/Health-Monitoring-Software,
// src/selftests/vision/screen.ts). Changes: the storage key, the card height, and optional
// storage and screen arguments so that the logic runs in unit tests.

export const CARD_MM = 85.6
export const CARD_HEIGHT_MM = 53.98
export const SCALE_KEY = 'lucide.screen.v1'

interface Saved {
  /** CSS pixels per millimetre. */
  cssPxPerMm: number
  ratio: number
  screenWidth: number
}

/** What identifies a screen and its zoom: the device pixel ratio and the screen width. */
export interface ScreenInfo {
  ratio: number
  screenWidth: number
}

export type ScaleStorage = Pick<Storage, 'getItem' | 'setItem'>

const here = (): ScreenInfo => ({ ratio: window.devicePixelRatio || 1, screenWidth: window.screen?.width ?? 0 })

function browserStorage(): ScaleStorage | null {
  try {
    return window.localStorage
  } catch {
    // Storage blocked (private mode, sandboxed frame): the scale is kept for this visit only.
    return null
  }
}

/** The saved scale, if it was made on this screen at this zoom; CSS pixels per mm. */
export function savedScale(storage: ScaleStorage | null = browserStorage(), now: ScreenInfo = here()): number | null {
  try {
    const s = JSON.parse(storage?.getItem(SCALE_KEY) ?? 'null') as Saved | null
    if (s && s.cssPxPerMm > 1 && s.ratio === now.ratio && s.screenWidth === now.screenWidth) return s.cssPxPerMm
  } catch {
    // Unreadable or unavailable: measure again.
  }
  return null
}

export function saveScale(cssPxPerMm: number, storage: ScaleStorage | null = browserStorage(), now: ScreenInfo = here()) {
  try {
    storage?.setItem(SCALE_KEY, JSON.stringify({ cssPxPerMm, ...now } satisfies Saved))
  } catch {
    // Kept for this visit only.
  }
}

/** A first guess before the card is matched: 96 CSS pixels to the inch. */
export const GUESS_CSS_PX_PER_MM = 96 / 25.4

/** The range of the size slider, CSS pixels per mm: from coarse desktop monitors to dense phones. */
export const MIN_CSS_PX_PER_MM = 2
export const MAX_CSS_PX_PER_MM = 9
