import { useState } from 'react'
import { Button, Label, cx } from '../../ui'
import type { LeverStatus } from './adapter'
import { COPY } from './copy'
import { formatDb, gaugeFraction, gaugeThreshold } from './gauge'
import { Dot } from './parts'
import { HEARING_RULE } from './rules'

/** The threshold on a line: green up to -7.5 dB, orange above, better on the left. */
function SrtGauge({ srt }: { srt: number }) {
  const at = gaugeFraction(srt) * 100
  const split = gaugeThreshold * 100
  // Keep the "You" label inside the gauge near its ends.
  const align = at < 8 ? 'translate-x-0' : at > 92 ? '-translate-x-full' : '-translate-x-1/2'
  return (
    <figure role="img" aria-label={COPY.result.gauge(formatDb(srt))} className="flex flex-col gap-3 pt-7">
      <div className="relative h-2">
        <span className="absolute inset-y-0 left-0 rounded-l-full bg-lever-green" style={{ width: `${split}%` }} />
        <span className="absolute inset-y-0 right-0 rounded-r-full bg-lever-orange" style={{ left: `${split}%` }} />
        <span
          className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-ink"
          style={{ left: `${at}%` }}
        />
        <span
          className={cx('absolute bottom-full mb-3 font-mono text-[11px] tracking-wide uppercase', align)}
          style={{ left: `${at}%` }}
        >
          You
        </span>
      </div>
      <div className="relative h-4 font-mono text-[11px] tracking-wide text-quiet uppercase">
        <span className="absolute left-0">{COPY.result.better}</span>
        <span className="absolute -translate-x-1/2 normal-case" style={{ left: `${split}%` }}>
          {formatDb(HEARING_RULE.orangeAbove)} dB
        </span>
        <span className="absolute right-0">{COPY.result.worse}</span>
      </div>
    </figure>
  )
}

/** The threshold, the `hearing` lever, the doctor to see and what Alan covers. */
export function ResultPanel({ srt, status, onRetake }: { srt: number; status: LeverStatus; onRetake: () => void }) {
  const [mapTapped, setMapTapped] = useState(false)
  const orange = status === 'orange'
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h3 className="flex items-center gap-3 text-2xl leading-tight font-medium tracking-[-0.03em]">
          <Dot status={status} />
          {orange ? COPY.result.orange : COPY.result.green}
        </h3>
        <p className="text-7xl font-medium tracking-[-0.05em] tabular-nums">
          {formatDb(srt)}
          <span className="ml-2 text-3xl tracking-[-0.03em] text-quiet">dB</span>
        </p>
        <p className="text-[15px] leading-relaxed font-light text-muted">{COPY.result.explain}</p>
      </div>

      <SrtGauge srt={srt} />

      <dl className="flex flex-col gap-6 border-t border-line pt-6">
        <div className="flex flex-col gap-2">
          <dt>
            <Label>{COPY.result.whoLabel}</Label>
          </dt>
          <dd className="text-[15px] leading-relaxed">{orange ? COPY.result.whoOrange : COPY.result.whoGreen}</dd>
        </div>
        <div className="flex flex-col gap-2">
          <dt>
            <Label>{COPY.result.coversLabel}</Label>
          </dt>
          <dd className="text-[15px] leading-relaxed">{COPY.result.covers.join(' ')}</dd>
        </div>
      </dl>

      <div className="flex flex-col items-start gap-3">
        <Button variant={orange ? 'primary' : 'secondary'} onClick={() => setMapTapped(true)}>
          {COPY.result.map}
        </Button>
        <p role="status" className="text-sm leading-relaxed font-light text-muted">
          {mapTapped ? COPY.result.mapDemo : COPY.result.mapNote}
        </p>
      </div>

      <div className="border-t border-line pt-6">
        <Button variant="link" onClick={onRetake}>
          {COPY.result.retake}
        </Button>
      </div>
    </div>
  )
}
