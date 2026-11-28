// One tumbling E. Copied from Pulsar (https://github.com/4woken/Health-Monitoring-Software,
// src/selftests/vision/parts.tsx, lines 58 to 97), switched to black on white.

import { useEffect, useRef } from 'react'
import type { Direction } from './acuity'

/**
 * One tumbling E, drawn in device pixels so its strokes are exact: five strokes tall, with the open
 * side pointing in `direction`.
 */
export function TumblingE({ unit, direction }: { unit: number; direction: Direction }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const ratio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1
  const size = unit * 5
  useEffect(() => {
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, size)
    ctx.fillStyle = '#000000'
    // The E opening to the right on a 5 by 5 grid, then turned.
    const cells: [number, number][] = []
    for (let r = 0; r < 5; r++) cells.push([0, r])
    for (const r of [0, 2, 4]) for (let col = 1; col < 5; col++) cells.push([col, r])
    for (const [col, row] of cells) {
      const [x, y] =
        direction === 'right'
          ? [col, row]
          : direction === 'left'
            ? [4 - col, row]
            : direction === 'down'
              ? [row, col]
              : [row, 4 - col]
      ctx.fillRect(x * unit, y * unit, unit, unit)
    }
  }, [unit, direction, size])
  return (
    <canvas
      ref={canvas}
      width={size}
      height={size}
      aria-hidden="true"
      style={{ width: size / ratio, height: size / ratio, imageRendering: 'pixelated' }}
    />
  )
}
