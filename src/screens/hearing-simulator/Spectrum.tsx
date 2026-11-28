// The live spectrum: the sound of the dinner (grey), what reaches the ears at the chosen age (black),
// and what is lost between the two (orange). The room can see the high pitches fade while one
// judge listens. Drawn on a canvas, from two analysers of the engine (engine.ts).

import { useEffect, useRef } from 'react'
import { Label } from '../../ui'
import { TICKS, bandEdges, bandLevels, xOf, yOf } from './spectrumBands'
import type { SimulatorEngine } from './engine'

const BANDS = 72
const EDGES = bandEdges(BANDS)
/** The centre of each band, on the log axis. */
const CENTRES = EDGES.slice(0, -1).map((f, i) => xOf(Math.sqrt(f * EDGES[i + 1])))

function cssColor(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

export function Spectrum({ engine, active }: { engine: () => SimulatorEngine; active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // The latest getter, so the drawing loop doesn't restart on every render of the screen.
  const engineNow = useRef(engine)
  useEffect(() => {
    engineNow.current = engine
  })

  useEffect(() => {
    const el = canvas.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    const ink = cssColor('--color-ink', '#1a1a1a')
    const quiet = cssColor('--color-quiet', '#8f8f8f')
    const lost = cssColor('--color-lever-orange', '#e2702a')
    const heard = cssColor('--color-line', '#e3e3e3')
    let frame = 0
    let before: Float32Array<ArrayBuffer> | null = null
    let after: Float32Array<ArrayBuffer> | null = null

    const draw = () => {
      const ratio = window.devicePixelRatio || 1
      const width = el.clientWidth
      const height = el.clientHeight
      if (el.width !== Math.round(width * ratio) || el.height !== Math.round(height * ratio)) {
        el.width = Math.round(width * ratio)
        el.height = Math.round(height * ratio)
      }
      g.setTransform(ratio, 0, 0, ratio, 0, 0)
      g.clearRect(0, 0, width, height)

      const pair = active ? engineNow.current().analysers() : null
      if (pair) {
        before ??= new Float32Array(pair.before.frequencyBinCount)
        after ??= new Float32Array(pair.after.frequencyBinCount)
        pair.before.getFloatFrequencyData(before)
        pair.after.getFloatFrequencyData(after)
        const binHz = pair.before.context.sampleRate / pair.before.fftSize
        const top = bandLevels(before, binHz, EDGES).map(yOf)
        const low = bandLevels(after, binHz, EDGES).map(yOf)
        const point = (x: number, y: number) => [x * width, height - y * (height - 8)] as const

        const area = (levels: number[], color: string) => {
          g.beginPath()
          g.moveTo(0, height)
          levels.forEach((y, i) => g.lineTo(...point(CENTRES[i], y)))
          g.lineTo(width, height)
          g.closePath()
          g.fillStyle = color
          g.fill()
        }
        const line = (levels: number[], color: string, widthPx: number, dash: number[]) => {
          g.beginPath()
          levels.forEach((y, i) => (i ? g.lineTo(...point(CENTRES[i], y)) : g.moveTo(...point(CENTRES[i], y))))
          g.setLineDash(dash)
          g.strokeStyle = color
          g.lineWidth = widthPx
          g.stroke()
          g.setLineDash([])
        }

        // Orange under the whole sound, then what is still heard on top: the orange left is the loss.
        g.globalAlpha = 0.55
        area(top, lost)
        g.globalAlpha = 1
        area(low, heard)
        line(top, quiet, 1, [3, 3])
        line(low, ink, 2, [])
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [active])

  return (
    <div className="flex flex-col gap-3">
      <div className="relative h-56 w-full overflow-hidden rounded-[14px] border border-line bg-white sm:h-64">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        {!active && (
          <p className="absolute inset-0 grid place-items-center px-6 text-center text-[15px] font-light text-muted">
            Play the dinner or turn on the mic to see the sound.
          </p>
        )}
      </div>
      <div className="relative h-4 font-mono text-[11px] text-quiet uppercase" aria-hidden="true">
        {TICKS.map((t) => (
          <span key={t.hz} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${xOf(t.hz) * 100}%` }}>
            {t.label}
          </span>
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-0 w-5 border-t border-dashed border-quiet" />
          <Label>The sound</Label>
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-0.5 w-5 bg-ink" />
          <Label>What reaches you</Label>
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-2.5 w-5 rounded-[3px] bg-lever-orange/60" />
          <Label>What you lose</Label>
        </li>
      </ul>
    </div>
  )
}
