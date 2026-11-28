// After the beep test: the member's ears against the median of people their age, today and at the
// age on the slider, as a dumbbell chart on an age scale (numbers in peers.ts).

import { Label, cx } from '../../ui'
import type { Sex } from './iso7029'
import { ageRange, earsHeadline, rowNote, type PeerRow } from './peers'

const MOVE = 'transition-[left,width] duration-300 ease-out motion-reduce:transition-none'

export function PeerComparison({ sex, rows }: { sex: Sex; rows: readonly PeerRow[] }) {
  const people = sex === 'female' ? 'women' : 'men'
  const [lo, hi] = ageRange(rows)
  const pct = (age: number) => ((age - lo) / (hi - lo)) * 100
  const at = (age: number) => `${pct(age)}%`

  return (
    <figure className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label className="text-ink">You and {people} your age</Label>
        <p className="text-2xl leading-tight font-medium tracking-[-0.03em] text-balance">{earsHeadline(rows[0])}</p>
      </div>

      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-full border-2 border-quiet bg-panel" />
          Median for {people} that age
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-full bg-ink" />
          Your ears
        </li>
      </ul>

      <ol className="flex flex-col gap-3">
        {rows.map((row) => {
          const older = row.ears > row.age
          const from = Math.min(row.age, row.ears)
          const to = Math.max(row.age, row.ears)
          return (
            <li key={row.label} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-4">
              <Label className="text-ink">{row.label}</Label>
              <div
                role="img"
                aria-label={`${row.label}: your ears sound ${row.ears}, the median is ${row.age}.`}
                className="relative h-16"
              >
                <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
                <span
                  className={cx(
                    'absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full',
                    older ? 'bg-lever-orange/60' : 'bg-lever-green/60',
                    MOVE,
                  )}
                  style={{ left: at(from), width: `${pct(to) - pct(from)}%` }}
                />
                <span
                  className={cx(
                    'absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-quiet bg-panel',
                    MOVE,
                  )}
                  style={{ left: at(row.age) }}
                />
                <span
                  className={cx('absolute bottom-0 -translate-x-1/2 font-mono text-[11px] text-quiet tabular-nums', MOVE)}
                  style={{ left: at(row.age) }}
                >
                  {row.age}
                </span>
                <span
                  className={cx(
                    'absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-4 ring-panel',
                    MOVE,
                  )}
                  style={{ left: at(row.ears) }}
                />
                <span
                  className={cx('absolute top-0 -translate-x-1/2 text-sm font-medium tabular-nums', MOVE)}
                  style={{ left: at(row.ears) }}
                >
                  {row.ears}
                </span>
              </div>
              <p className="col-start-2 text-sm font-light text-muted">{rowNote(sex, row)}</p>
            </li>
          )
        })}
      </ol>

      <figcaption className="text-sm leading-relaxed font-light text-muted">
        Medians from the ISO 7029 standard (2000 edition): half of {people} of each age hear better, half worse.
      </figcaption>
    </figure>
  )
}
