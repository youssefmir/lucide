// Matching a bank card on the screen, once per screen, so that sizes on screen are true millimetres.
// Adapted from Pulsar's ScreenScale (https://github.com/4woken/Health-Monitoring-Software,
// src/selftests/vision/parts.tsx): the card stands upright here, so that its outline fits a phone.

import { useState } from 'react'
import { Button } from '../../ui'
import {
  CARD_HEIGHT_MM,
  CARD_MM,
  GUESS_CSS_PX_PER_MM,
  MAX_CSS_PX_PER_MM,
  MIN_CSS_PX_PER_MM,
  saveScale,
} from './screen'

const clamp = (v: number) => Math.min(MAX_CSS_PX_PER_MM, Math.max(MIN_CSS_PX_PER_MM, v))

export const roundControl =
  'grid size-13 shrink-0 place-items-center rounded-full border border-line bg-pill text-2xl font-light transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink'

export function CardCalibration({
  initial,
  onDone,
}: {
  /** The scale to start from, CSS pixels per mm: the saved one, if any. */
  initial: number | null
  onDone: (cssPxPerMm: number) => void
}) {
  const [scale, setScale] = useState(() => clamp(initial ?? GUESS_CSS_PX_PER_MM))
  const step = (by: number) => setScale((s) => clamp(Number((s + by).toFixed(3))))
  // Upright: the card's short side across the screen.
  const width = CARD_HEIGHT_MM * scale
  const height = CARD_MM * scale
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-center overflow-hidden rounded-[16px] border border-line bg-white py-6">
        <div
          role="img"
          aria-label="Card outline"
          className="grid shrink-0 place-items-center border-2 border-ink font-mono text-[11px] tracking-wide text-quiet uppercase"
          style={{ width, height, borderRadius: 3 * scale }}
        >
          Your card here
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => step(-0.02)} aria-label="Smaller" className={roundControl}>
          −
        </button>
        <input
          type="range"
          min={MIN_CSS_PX_PER_MM}
          max={MAX_CSS_PX_PER_MM}
          step={0.01}
          value={scale}
          onChange={(e) => setScale(clamp(Number(e.target.value)))}
          aria-label="Outline size"
          className="h-13 min-w-0 flex-1 cursor-pointer accent-ink"
        />
        <button type="button" onClick={() => step(0.02)} aria-label="Larger" className={roundControl}>
          +
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button
          onClick={() => {
            saveScale(scale)
            onDone(scale)
          }}
        >
          Save the size
        </Button>
        <span className="text-sm font-light text-muted">Kept on this device, for this screen.</span>
      </div>
    </div>
  )
}
