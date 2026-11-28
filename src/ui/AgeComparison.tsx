// A dumbbell chart: the member's result against the typical result for people their age, and for
// people of an older age, one row each. Shared by the tests that have age norms (hearing, vision,
// mobility, watch data); the norms and their sources live next to each test.

import { Label, cx } from '.'

export interface ComparisonRow {
  /** "Your age", "At 70". */
  label: string
  /** The typical result for people of that age. */
  typical: number
  /** The member's result on that row. */
  you: number
  /** One line under the row: "4 years older · 5 dB more loss at 4 kHz". */
  note?: string
}

const MOVE = 'transition-[left,width] duration-300 ease-out motion-reduce:transition-none'

export function AgeComparison({
  label,
  headline,
  legend,
  rows,
  domain,
  format,
  better,
  caption,
}: {
  /** The mono label above the headline. */
  label: string
  headline: string
  legend: { typical: string; you: string }
  rows: readonly ComparisonRow[]
  /** The ends of the scale. Results outside it sit on its edge. */
  domain: readonly [number, number]
  format: (value: number) => string
  /** Which way is better: the gap is green on that side, orange on the other, grey for neither. */
  better: 'higher' | 'lower' | 'neither'
  /** Where the typical results come from. */
  caption?: string
}) {
  const [lo, hi] = domain
  const pct = (value: number) => Math.min(100, Math.max(0, ((value - lo) / (hi - lo)) * 100))
  const at = (value: number) => `${pct(value)}%`

  return (
    <figure className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label className="text-ink">{label}</Label>
        <p className="text-2xl leading-tight font-medium tracking-[-0.03em] text-balance">{headline}</p>
      </div>

      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-full border-2 border-quiet bg-panel" />
          {legend.typical}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-full bg-ink" />
          {legend.you}
        </li>
      </ul>

      <ol className="flex flex-col gap-3">
        {rows.map((row) => {
          const worse = better === 'higher' ? row.you < row.typical : row.you > row.typical
          const gap = better === 'neither' ? 'bg-quiet/50' : worse ? 'bg-lever-orange/60' : 'bg-lever-green/60'
          const from = Math.min(pct(row.you), pct(row.typical))
          const to = Math.max(pct(row.you), pct(row.typical))
          return (
            <li key={row.label} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-4">
              <Label className="text-ink">{row.label}</Label>
              <div
                role="img"
                aria-label={`${row.label}: ${legend.you.toLowerCase()} ${format(row.you)}, ${legend.typical.toLowerCase()} ${format(row.typical)}.`}
                className="relative h-16"
              >
                <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
                <span
                  className={cx('absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full', gap, MOVE)}
                  style={{ left: `${from}%`, width: `${to - from}%` }}
                />
                <span
                  className={cx(
                    'absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-quiet bg-panel',
                    MOVE,
                  )}
                  style={{ left: at(row.typical) }}
                />
                <span
                  className={cx('absolute bottom-0 -translate-x-1/2 font-mono text-[11px] whitespace-nowrap text-quiet tabular-nums', MOVE)}
                  style={{ left: at(row.typical) }}
                >
                  {format(row.typical)}
                </span>
                <span
                  className={cx(
                    'absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-4 ring-panel',
                    MOVE,
                  )}
                  style={{ left: at(row.you) }}
                />
                <span
                  className={cx('absolute top-0 -translate-x-1/2 text-sm font-medium whitespace-nowrap tabular-nums', MOVE)}
                  style={{ left: at(row.you) }}
                >
                  {format(row.you)}
                </span>
              </div>
              {row.note && <p className="col-start-2 text-sm font-light text-muted">{row.note}</p>}
            </li>
          )
        })}
      </ol>

      {caption && <figcaption className="text-sm leading-relaxed font-light text-muted">{caption}</figcaption>}
    </figure>
  )
}
