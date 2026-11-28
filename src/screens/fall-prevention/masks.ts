import type { Hazard, HazardMask } from './hazards'

const DISPLAY_SIZE = 192

/** Reject masks that spill across the scene. Trace the remaining silhouette at display resolution. */
export function maskOutline(pixels: ArrayLike<number>, width: number, height: number, box: Hazard['box']): HazardMask | undefined {
  const scale = DISPLAY_SIZE / Math.max(width, height)
  const columns = Math.max(1, Math.round(width * scale))
  const rows = Math.max(1, Math.round(height * scale))
  const left = Math.max(0, Math.floor((box.xmin - 0.03) * columns))
  const right = Math.min(columns, Math.ceil((box.xmax + 0.03) * columns))
  const top = Math.max(0, Math.floor((box.ymin - 0.03) * rows))
  const bottom = Math.min(rows, Math.ceil((box.ymax + 0.03) * rows))
  const path: string[] = []
  let total = 0
  let inside = 0

  for (let y = 0; y < rows; y += 1) {
    const sourceRow = Math.min(height - 1, Math.floor((y + 0.5) * height / rows)) * width
    let start = -1
    for (let x = 0; x <= columns; x += 1) {
      const foreground = x < columns && pixels[sourceRow + Math.floor((x + 0.5) * width / columns)] === 1
      if (foreground) total += 1
      if (foreground && x >= left && x < right && y >= top && y < bottom) {
        if (start === -1) start = x
        inside += 1
      } else if (start !== -1) {
        path.push(`M${start} ${y}h${x - start}v1H${start}Z`)
        start = -1
      }
    }
  }

  if (inside < 3 || inside < total * 0.55) return
  return { path: path.join(''), width: columns, height: rows }
}
