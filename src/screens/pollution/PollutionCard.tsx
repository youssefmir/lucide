// The air where the member lives (issue 08): the last card of the questionnaire section.
// Mean PM2.5 over 12 months from Open-Meteo (CAMS) against the WHO 2021 guidelines. It sets the
// `pollution` lever and `results.pm25Mean`, `pm25Today` and `pm25Place`. Offline, the saved
// Paris sample takes over and the card says so.

import { useId, useRef, useState, type FormEvent } from 'react'
import type { LeverStatus } from '../../levers'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Card, Chip, Label, StatusDot, cx } from '../../ui'
import {
  checkupResults,
  describeError,
  loadReading,
  locate,
  sampleReading,
  savedAir,
  searchPlaces,
  type Place,
  type PollutionReading,
} from './airQuality'
import { CREDIT, CREDIT_URL, LICENCE, LICENCE_URL, WHO_PM25_ANNUAL } from './constants'
import { meterScale, pollutionStatus } from './rules'
import { airView, COPY, savedAirView, type AirView } from './view'

type Phase =
  | { kind: 'ask'; error?: string }
  | { kind: 'busy'; message: string }
  | { kind: 'pick'; places: Place[] }
  | { kind: 'shown'; view: AirView }

export interface PollutionCardProps {
  /** The card's number in the questionnaire, for its label ("11 / Air pollution"). */
  n?: number
  /** Anchor id, so the questionnaire can scroll to the card. */
  id?: string
  className?: string
}

export function PollutionCard({ n, id, className }: PollutionCardProps) {
  const { statuses, results, setStatus, setResults } = useCheckup()
  const [phase, setPhase] = useState<Phase>(() => {
    const saved = savedAir(results)
    return saved ? { kind: 'shown', view: savedAirView(saved) } : { kind: 'ask' }
  })
  const [query, setQuery] = useState('')
  const request = useRef(0)
  const inputId = useId()

  function show(reading: PollutionReading) {
    setStatus('pollution', pollutionStatus(reading.annualMean))
    setResults(checkupResults(reading))
    setPhase({ kind: 'shown', view: airView(reading) })
  }

  async function loadFor(place: Place) {
    const ticket = ++request.current
    setPhase({ kind: 'busy', message: COPY.loading(place.id === 'here' ? 'your position' : place.name) })
    const reading = await loadReading(place)
    if (ticket === request.current) show(reading)
  }

  async function search(event: FormEvent) {
    event.preventDefault()
    const typed = query.trim()
    if (!typed) {
      setPhase({ kind: 'ask', error: COPY.empty })
      return
    }
    const ticket = ++request.current
    setPhase({ kind: 'busy', message: COPY.searching })
    try {
      const places = await searchPlaces(typed)
      if (ticket !== request.current) return
      if (places.length === 0) setPhase({ kind: 'ask', error: COPY.noMatch(typed) })
      else if (places.length === 1) await loadFor(places[0])
      else setPhase({ kind: 'pick', places })
    } catch (error) {
      // No place search means no network: the saved sample keeps the demo going.
      if (ticket === request.current) show(sampleReading(describeError(error)))
    }
  }

  async function locateMe() {
    const ticket = ++request.current
    setPhase({ kind: 'busy', message: COPY.locating })
    try {
      const place = await locate()
      if (ticket === request.current) await loadFor(place)
    } catch (error) {
      if (ticket === request.current) setPhase({ kind: 'ask', error: `${describeError(error)} ${COPY.typeInstead}` })
    }
  }

  const status = statuses.pollution

  return (
    <div id={id} className={cx('scroll-mt-28', className)}>
      <Card className="flex h-full flex-col gap-6">
        <div className="flex items-start justify-between gap-4">
          <Label>
            {n ? `${String(n).padStart(2, '0')} / ` : ''}
            {COPY.label}
          </Label>
          {phase.kind === 'shown' && <StatusChip status={status} />}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-xl leading-snug font-medium tracking-[-0.02em]">{COPY.question}</h3>
          <p className="max-w-2xl text-[15px] leading-relaxed font-light text-muted">
            {COPY.share} {COPY.why}
          </p>
        </div>

        {phase.kind === 'ask' && (
          <div className="flex flex-col gap-4">
            <form onSubmit={search} className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor={inputId} className="sr-only">
                {COPY.inputLabel}
              </label>
              <input
                id={inputId}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={COPY.placeholder}
                enterKeyHint="search"
                className="h-13 w-full min-w-0 shrink-0 rounded-full border border-line bg-pill px-6 text-base placeholder:text-quiet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:w-auto sm:flex-1"
              />
              <Button type="submit" variant="secondary" className="justify-center">
                {COPY.search}
              </Button>
            </form>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Button variant="link" onClick={locateMe}>
                {COPY.locate}
              </Button>
              <span className="text-sm font-light text-muted">{COPY.privacy}</span>
            </div>
            {phase.error && (
              <p role="alert" className="text-[15px]">
                {phase.error}
              </p>
            )}
          </div>
        )}

        {phase.kind === 'busy' && (
          <p role="status" className="flex items-center gap-3 text-[15px] font-light text-muted">
            <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-lever-unknown" />
            {phase.message}
          </p>
        )}

        {phase.kind === 'pick' && (
          <div className="flex flex-col gap-3">
            <p className="text-[15px] font-light text-muted">{COPY.pick}</p>
            <ul>
              {phase.places.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => loadFor(place)}
                    className="flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-line py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    <span className="text-lg font-medium tracking-[-0.02em]">{place.name}</span>
                    <span className="text-sm font-light text-muted">
                      {[place.postcode, place.detail].filter(Boolean).join(' · ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div>
              <Button variant="link" onClick={() => setPhase({ kind: 'ask' })}>
                {COPY.searchAgain}
              </Button>
            </div>
          </div>
        )}

        {phase.kind === 'shown' && <Reading view={phase.view} onChange={() => setPhase({ kind: 'ask' })} />}
      </Card>
    </div>
  )
}

function StatusChip({ status }: { status: LeverStatus }) {
  const word = { green: 'Fine', orange: 'Act on it', unknown: 'Unknown' }[status]
  return (
    <span className="shrink-0">
      <Chip>
        <span className="flex items-center gap-2 whitespace-nowrap">
          <StatusDot status={status} />
          {word}
        </span>
      </Chip>
    </span>
  )
}

function Reading({ view, onChange }: { view: AirView; onChange: () => void }) {
  const status = pollutionStatus(view.mean)
  return (
    <div className="flex flex-col gap-6">
      {view.notice && (
        <p role="status" className="rounded-2xl border border-line bg-pill px-5 py-4 text-[15px] leading-relaxed">
          {view.notice}
        </p>
      )}

      <div className="grid gap-6 rounded-2xl border border-line bg-pill p-5 sm:p-6 lg:grid-cols-2 lg:gap-10">
        <div>
          <Label>{view.placeLabel}</Label>
          <p className="mt-3 flex items-baseline gap-2">
            <span className="text-6xl font-medium tracking-[-0.04em]">{view.mean.toFixed(1)}</span>
            <span className="text-lg text-muted">{COPY.unit}</span>
          </p>
          <p className="mt-2 text-[15px] leading-relaxed font-light text-muted">{view.meanLine}</p>
          <Meter mean={view.mean} status={status} />
        </div>
        <div className="flex flex-col gap-3 text-[15px] leading-relaxed font-light">
          {view.todayLine && <p>{view.todayLine}</p>}
          {view.daysLine && <p>{view.daysLine}</p>}
          <p className="text-muted">{view.gridLine}</p>
        </div>
      </div>

      <div>
        <p className="text-xl font-medium tracking-[-0.02em]">{COPY.tipsTitle}</p>
        <ol className="mt-3">
          {COPY.tips.map((tip, i) => (
            <li key={tip} className="grid grid-cols-[2.5rem_1fr] border-t border-line py-3 text-[15px] font-light last:border-b">
              <Label className="pt-0.5">{String(i + 1).padStart(2, '0')}</Label>
              {tip}
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="link" onClick={onChange}>
          {COPY.change}
        </Button>
        <Label>
          {COPY.credit}:{' '}
          <a href={CREDIT_URL} target="_blank" rel="noreferrer" className="underline decoration-ink/25 underline-offset-4 hover:text-ink">
            {CREDIT}
          </a>{' '}
          (
          <a href={LICENCE_URL} target="_blank" rel="noreferrer" className="underline decoration-ink/25 underline-offset-4 hover:text-ink">
            {LICENCE}
          </a>
          )
        </Label>
      </div>
    </div>
  )
}

/** The 12-month mean on a bar, with the WHO annual guideline marked. Hand-written SVG. */
function Meter({ mean, status }: { mean: number; status: LeverStatus }) {
  const { max, fill, mark } = meterScale(mean, WHO_PM25_ANNUAL)
  const tone = status === 'orange' ? 'var(--color-lever-orange)' : 'var(--color-lever-green)'
  const at = (ratio: number) => `${(ratio * 100).toFixed(2)}%`
  return (
    <svg
      role="img"
      aria-label={`${mean.toFixed(1)} ${COPY.unit} on a scale from 0 to ${max}, with the WHO guideline at ${WHO_PM25_ANNUAL}`}
      width="100%"
      height="52"
      className="mt-5 overflow-visible"
    >
      <text x={at(mark)} y="10" textAnchor="middle" className="fill-ink font-mono text-[10px] tracking-wide uppercase">
        WHO {WHO_PM25_ANNUAL}
      </text>
      <rect x="0" y="20" width="100%" height="10" rx="5" fill={tone} fillOpacity="0.18" />
      <rect x="0" y="20" width={at(fill)} height="10" rx="5" fill={tone} />
      <line x1={at(mark)} x2={at(mark)} y1="15" y2="35" stroke="var(--color-pill)" strokeWidth="4" />
      <line x1={at(mark)} x2={at(mark)} y1="15" y2="35" stroke="var(--color-ink)" strokeWidth="2" />
      <text x="0" y="50" className="fill-quiet font-mono text-[10px]">
        0
      </text>
      <text x="100%" y="50" textAnchor="end" className="fill-quiet font-mono text-[10px]">
        {max} {COPY.unit}
      </text>
    </svg>
  )
}
