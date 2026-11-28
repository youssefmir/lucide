import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Card, Screen, cx } from '../../ui'
import { AlanLinks, ALAN_MO, ALAN_PHYSIO } from '../../ui/alan'
import { AddToSummary } from '../../ui/AddToSummary'
import { downloadText } from '../../ui/download'
import { EXAMPLES, HAZARD_GUIDANCE, PHOTO_HAZARD_TYPES, PHOTO_LABELS, ROOM_CHECKS, type Hazard, type Room, type ScanRequest, type ScanResponse } from './hazards'
import type { ChairCameraResult } from './ChairCamera'
import { MobilityCheck } from './MobilityCheck'
import { HomeFollowUp } from './HomeFollowUp'
import { ClaudeCheck } from './ClaudeCheck'

const FALL_ADVICE = 'Tell your GP about the falls and ask for a fall assessment.'
const BONE_ADVICE = 'Tell your GP about the fracture. Ask whether a bone health assessment is appropriate.'
const BONE_SOURCE = 'https://pubmed.ncbi.nlm.nih.gov/29254858/'
const EXAMPLE_AFTER = '/images/fall-prevention-hallway-after.webp'
const SOURCE = 'https://www.ameli.fr/assure/sante/bons-gestes/seniors/prevenir-chutes-personnes-agees'
const CDC_SOURCE = 'https://www.cdc.gov/steadi/pdf/steadi-brochure-checkforsafety-508.pdf'
const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type HazardType = keyof typeof HAZARD_GUIDANCE
type Phase = 'loading' | 'scanning' | 'segmenting' | 'complete' | 'failed'

const SCAN_MESSAGES: Record<Phase, string> = {
  loading: 'Downloading the photo checker. The first scan may take a while.',
  scanning: 'Looking for objects in your photo.',
  segmenting: 'Drawing the object outlines. You can start checking the list now.',
  complete: '',
  failed: 'The photo check did not finish. Try another photo, or check your passage by hand.',
}

function ChecklistItem({ type, number, active, onChange }: {
  type: HazardType
  number?: number
  active: boolean
  onChange: () => void
}) {
  const descriptionId = useId()
  const { label, action } = HAZARD_GUIDANCE[type]
  return (
    <label className="flex cursor-pointer items-start gap-3 border-b border-line py-3 last:border-b-0">
      <input
        type="checkbox"
        checked={active}
        onChange={onChange}
        className="mt-0.5 size-5 shrink-0 accent-ink"
        aria-label={label}
        aria-describedby={descriptionId}
      />
      <span className="space-y-1">
        <span className="flex items-center gap-2 font-medium">
          {number !== undefined && <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-ink text-xs text-white">{number}</span>}
          {label}
        </span>
        <span id={descriptionId} className="block text-[15px] leading-snug font-light text-muted">
          {action}
        </span>
      </span>
    </label>
  )
}

function RoomPhoto({ src, alt, example, hazards, confirmed }: {
  src: string
  alt: string
  example: boolean
  hazards: Hazard[]
  confirmed: Set<HazardType>
}) {
  return (
    <figure className="min-w-0">
      <div className="relative overflow-hidden rounded-[20px] bg-panel">
        <img
          src={src}
          loading={example ? 'lazy' : 'eager'}
          alt={alt}
          className="block h-auto w-full"
        />
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden="true"
        >
          {hazards.map(({ type, box, mask }) => {
            const colour = confirmed.has(type) ? '#086342' : '#9f4a0a'
            return mask ? (
              <path
                key={type}
                data-hazard-mask={type}
                d={mask.path}
                transform={`scale(${100 / mask.width} ${100 / mask.height})`}
                fill={colour}
                fillOpacity="0.58"
              />
            ) : (
              <rect
                key={type}
                x={box.xmin * 100}
                y={box.ymin * 100}
                width={(box.xmax - box.xmin) * 100}
                height={(box.ymax - box.ymin) * 100}
                stroke={colour}
                fill={colour}
                fillOpacity="0.16"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
            )
          })}
        </svg>
        {hazards.map(({ type, box }, index) => (
          <span
            key={type}
            aria-hidden
            style={{ left: `${Math.min(box.xmin * 100, 63)}%`, top: `${Math.min(box.ymin * 100, 88)}%` }}
            className="pointer-events-none absolute whitespace-nowrap rounded-full bg-ink px-2 py-1 text-[11px] leading-tight font-medium text-white shadow-sm sm:text-xs"
          >
            {index + 1} {PHOTO_LABELS[type]}
          </span>
        ))}
      </div>
      <figcaption className="mt-2 text-sm text-muted">
        {example ? 'An example photo.' : 'Marked by the photo checker. Confirm what is really in your path.'}
      </figcaption>
    </figure>
  )
}

function FallPreventionCheck() {
  const { goTo } = useNavigation()
  const { results, memberId } = useCheckup()
  const [room, setRoom] = useState<Room>('Hallway')
  const [photoUrl, setPhotoUrl] = useState<string>()
  const [photoFile, setPhotoFile] = useState<File>()
  const [before, setBefore] = useState<{ url: string; file: File }>()
  const [showExampleAfter, setShowExampleAfter] = useState(false)
  const [hazards, setHazards] = useState<Hazard[]>([])
  const [phase, setPhase] = useState<Phase>('complete')
  const [fileError, setFileError] = useState('')
  const [confirmed, setConfirmed] = useState<Set<HazardType>>(() => new Set())
  const [repeatedFalls, setRepeatedFalls] = useState<boolean>()
  const [fracture, setFracture] = useState<boolean>()
  const [chairCameraResult, setChairCameraResult] = useState<ChairCameraResult>()
  const [mobilityTimes, setMobilityTimes] = useState<Partial<Record<'walk' | 'chair', number>>>({})
  const filePicker = useRef<HTMLInputElement>(null)
  const stopScan = useRef<() => void>(() => {})

  useEffect(() => () => stopScan.current(), [])
  useEffect(() => () => {
    if (photoUrl) URL.revokeObjectURL(photoUrl)
  }, [photoUrl])
  useEffect(() => () => {
    if (before) URL.revokeObjectURL(before.url)
  }, [before])

  const example = !photoUrl
  const examplePhoto = EXAMPLES[room]
  const visibleHazards = example && !hazards.length ? examplePhoto.hazards : hazards
  const hasOutlines = visibleHazards.some((hazard) => !!hazard.mask)
  const unmarkedTypes = PHOTO_HAZARD_TYPES
    .filter((type) => !visibleHazards.some((hazard) => hazard.type === type))
  const busy = phase === 'loading' || phase === 'scanning'
  const actions: string[] = Array.from(confirmed, (type) => HAZARD_GUIDANCE[type].action)
  if (repeatedFalls) actions.push(FALL_ADVICE)
  if (fracture) actions.push(BONE_ADVICE)
  if (mobilityTimes.walk !== undefined) actions.push(`Timed Up and Go · ${mobilityTimes.walk.toFixed(1)} seconds`)
  if (mobilityTimes.chair !== undefined) {
    actions.push(`Five chair rises · ${mobilityTimes.chair.toFixed(1)} seconds${chairCameraResult ? ' · camera estimate' : ''}`)
    if (chairCameraResult) actions.push(`Standing times · ${chairCameraResult.splits.map((s) => s.toFixed(1) + ' s').join(', ')}`)
  }

  function toggle(type: HazardType) {
    setConfirmed((previous) => {
      const next = new Set(previous)
      if (next.has(type)) next.delete(type)
      else next.add(type)
      return next
    })
  }

  function showExample(nextRoom: Room) {
    if (example && room === nextRoom) return
    stopScan.current()
    setRoom(nextRoom)
    setPhase('complete')
    setPhotoUrl(undefined)
    setPhotoFile(undefined)
    setBefore(undefined)
    setShowExampleAfter(false)
    setHazards([])
    setFileError('')
    setConfirmed(new Set())
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const photo = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!photo) return
    if (!SUPPORTED_TYPES.includes(photo.type) || photo.size > 20 * 1024 * 1024) {
      setFileError('Choose a JPEG, PNG or WebP photo. If it is too large, try a smaller copy.')
      return
    }

    stopScan.current()
    setPhotoUrl(URL.createObjectURL(photo))
    setPhotoFile(photo)
    setFileError('')
    setConfirmed(new Set())
    setHazards([])
    setPhase('loading')

    scan(photo)
  }

  function scan(photo: File, targets?: Hazard[]) {
    let latest = targets
    try {
      const worker = new Worker(new URL('./detector.worker.ts', import.meta.url), { type: 'module' })
      const finish = (status: 'complete' | 'failed') => {
        stopScan.current()
        setPhase(status)
      }
      const fallback = () => finish(latest ? 'complete' : 'failed')
      const deadline = window.setTimeout(fallback, 120_000)
      stopScan.current = () => {
        window.clearTimeout(deadline)
        worker.terminate()
        stopScan.current = () => {}
      }
      worker.onmessage = ({ data }: MessageEvent<ScanResponse>) => {
        if (data.status === 'scanning' || data.status === 'segmenting') setPhase(data.status)
        if (data.status === 'detected' || data.status === 'done') {
          latest = data.hazards
          setHazards(data.hazards)
          if (data.status === 'done') finish('complete')
        }
        if (data.status === 'failed') fallback()
      }
      worker.onerror = fallback
      worker.postMessage({ photo, hazards: targets } satisfies ScanRequest)
    } catch {
      stopScan.current()
      setPhase(latest ? 'complete' : 'failed')
    }
  }

  async function segmentExample() {
    stopScan.current()
    const controller = new AbortController()
    stopScan.current = () => controller.abort()
    setPhase('segmenting')
    try {
      const response = await fetch(examplePhoto.src, { signal: controller.signal })
      if (!response.ok) throw new Error('Example photo unavailable')
      const photo = new File([await response.blob()], 'room.webp', { type: 'image/webp' })
      if (!controller.signal.aborted) scan(photo, examplePhoto.hazards)
    } catch {
      if (!controller.signal.aborted) setPhase('complete')
    }
  }

  function chooseRoom(next: Room) {
    if (next === room) return
    setRoom(next)
    const nextChecks: readonly HazardType[] = ROOM_CHECKS[next]
    const unavailable = new Set<HazardType>(ROOM_CHECKS[room].filter((type) => !nextChecks.includes(type)))
    setConfirmed((active) => new Set([...active].filter((type) => !unavailable.has(type))))
    setBefore(undefined)
  }

  function downloadChecklist() {
    downloadText('lucide-fall-prevention.txt', ['My fall prevention checklist', '', ...actions.map((item) => `- ${item}`), '', SOURCE, CDC_SOURCE])
  }

  return (
    <Screen
      id="fall-prevention"
      title="Prevent falls at home."
      lede="Clear the path before you trip. Take a photo of a hallway or bathroom you use every day, floor in view, and Lucide marks what to move."
      footer={<Button variant="secondary" onClick={() => goTo('result')}>My summary</Button>}
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0">
          <fieldset className="mb-4 flex flex-wrap items-center gap-2">
            <legend className="sr-only">Example photos</legend>
            <span className="mr-1 text-sm text-muted">Examples</span>
            {(['Hallway', 'Bathroom'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={example && room === option}
                className={cx(
                  'rounded-full border px-3.5 py-1.5 text-sm transition-colors',
                  example && room === option ? 'border-ink' : 'border-line text-muted hover:text-ink',
                )}
                onClick={() => showExample(option)}
              >
                {option}
              </button>
            ))}
          </fieldset>
          <RoomPhoto
            src={photoUrl ?? examplePhoto.src}
            alt={example ? examplePhoto.alt : 'Your photo of the walking path.'}
            example={example}
            hazards={visibleHazards}
            confirmed={confirmed}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={filePicker}
              type="file"
              accept={SUPPORTED_TYPES.join(',')}
              aria-label="Choose a photo"
              onChange={choosePhoto}
              hidden
            />
            <Button onClick={() => filePicker.current?.click()}>Choose a photo</Button>
          </div>
          <p className="text-sm font-light text-muted">Your photo stays in this browser unless you ask Claude.</p>
          {example && !hasOutlines && phase !== 'segmenting' && <Button variant="link" className="self-start" onClick={() => void segmentExample()}>Show object outlines</Button>}
          {photoFile && (
            <label className="flex flex-wrap items-center gap-2 text-sm font-medium">
              Which room is this?
              <select
                className="min-h-10 rounded-xl border border-line bg-white px-3"
                value={room}
                onChange={(event) => chooseRoom(event.currentTarget.value === 'Bathroom' ? 'Bathroom' : 'Hallway')}
              >
                <option value="Hallway">Hallway or other passage</option>
                <option value="Bathroom">Bathroom</option>
              </select>
            </label>
          )}
          {example && room === 'Hallway' && (
            <Button variant="link" className="self-start" onClick={() => setShowExampleAfter((open) => !open)}>
              {showExampleAfter ? 'Hide the after photo' : 'See the hallway after changes'}
            </Button>
          )}
          {photoFile && (
            <div className="flex flex-wrap gap-3">
              {!before && <Button variant="link" onClick={() => setBefore({ url: URL.createObjectURL(photoFile), file: photoFile })}>Set as before photo</Button>}
              {before && <Button variant="link" onClick={() => setBefore(undefined)}>Clear comparison</Button>}
            </div>
          )}
          {before && before.file === photoFile && <p className="text-sm">After making a change, choose another photo of the same path.</p>}
          {fileError && <p role="alert" className="text-sm">{fileError}</p>}
          <div aria-live="polite">
            {phase !== 'complete' && <p className="text-sm">{SCAN_MESSAGES[phase]}</p>}
            {!example && phase === 'complete' && visibleHazards.length === 0 && (
              <p className="text-sm">No objects were marked. Check the path yourself using the list below.</p>
            )}
          </div>
          {visibleHazards.length > 0 && (
            <fieldset>
              <legend className="mb-1 font-medium">Tick what gets in your way</legend>
              {visibleHazards.map(({ type }, index) => (
                <ChecklistItem key={type} type={type} number={index + 1} active={confirmed.has(type)} onChange={() => toggle(type)} />
              ))}
            </fieldset>
          )}
          {!busy && (
            <ClaudeCheck
              getPhoto={async () => photoFile ?? (await (await fetch(examplePhoto.src)).blob())}
              photoKey={photoUrl ?? examplePhoto.src}
              room={room}
              detected={visibleHazards.map((hazard) => hazard.type)}
              confirmed={confirmed}
              onConfirm={(types) => setConfirmed((previous) => new Set([...previous, ...types]))}
            />
          )}
          {!busy && unmarkedTypes.length > 0 && (
            <details>
              <summary className="w-fit cursor-pointer text-sm text-muted underline decoration-ink/25 underline-offset-4 hover:text-ink">Other objects to check</summary>
              <div className="mt-1">
                {unmarkedTypes.map((type) => (
                  <ChecklistItem key={type} type={type} active={confirmed.has(type)} onChange={() => toggle(type)} />
                ))}
              </div>
            </details>
          )}
        </div>
      </div>

      {(example && room === 'Hallway' && showExampleAfter || before && photoUrl && before.file !== photoFile) && (
        <Card className="space-y-3">
          <h3 className="text-xl font-medium">{example ? 'Compare the example hallway' : 'Compare your photos'}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ['Before', example ? EXAMPLES.Hallway.src : before?.url],
              ['After', example ? EXAMPLE_AFTER : photoUrl],
            ].map(([label, src]) => <figure key={label}>
              <img alt={`${label} photo of the walking path`} src={src} className="aspect-[4/3] w-full rounded-xl bg-white object-contain" />
              <figcaption className="mt-1">{label}</figcaption>
            </figure>)}
          </div>
          {example && <p className="text-sm text-muted">The rug, cable and box are gone.</p>}
        </Card>
      )}

      <HomeFollowUp memberId={memberId} room={example ? room + ' example' : room} selected={confirmed} />

      <MobilityCheck times={mobilityTimes} onResult={(test, seconds, camera) => {
        setMobilityTimes((prev) => ({ ...prev, [test]: seconds }))
        if (test === 'chair') setChairCameraResult(camera)
      }} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-xl font-medium">Check the route in person</h3>
          <fieldset>
            <legend className="mb-2 font-medium">{room === 'Bathroom' ? 'In the bathroom' : 'In the hallway or on the stairs'}</legend>
            {ROOM_CHECKS[room].map((type) => (
              <ChecklistItem key={type} type={type} active={confirmed.has(type)} onChange={() => toggle(type)} />
            ))}
          </fieldset>
          <fieldset className="mt-5">
            <legend className="mb-2 font-medium">Have you fallen more than once in the past year?</legend>
            <div className="flex flex-wrap gap-5">
              {[true, false].map((answer) => (
                <label key={String(answer)} className="flex min-h-10 cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="repeated-falls"
                    className="size-5 accent-ink"
                    checked={repeatedFalls === answer}
                    onChange={() => setRepeatedFalls(answer)}
                  />
                  {answer ? 'Yes' : 'No'}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-5">
            <legend className="mb-2 font-medium">Have you broken a bone after a minor bump or a fall from standing height?</legend>
            <div className="flex flex-wrap gap-5">
              {[true, false].map((answer) => <label key={String(answer)} className="flex min-h-10 cursor-pointer items-center gap-2">
                <input type="radio" name="low-impact-fracture" className="size-5 accent-ink" checked={fracture === answer}
                  onChange={() => setFracture(answer)} />
                {answer ? 'Yes' : 'No'}
              </label>)}
            </div>
          </fieldset>
          {fracture && <a className="text-sm underline underline-offset-4" href={BONE_SOURCE}>Evidence on fracture prevention</a>}
        </Card>

        <Card>
          <h3 className="mb-2 text-xl font-medium">Your fall prevention checklist</h3>
          {actions.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5">
              {actions.map((action) => <li key={action}>{action}</li>)}
            </ul>
          ) : (
            <p className="text-sm text-muted">Tick any items that apply to add them here.</p>
          )}
          {actions.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-3">
              <AddToSummary topic="falls" note={{
                action: repeatedFalls ? FALL_ADVICE : fracture ? BONE_ADVICE : 'Review the checklist with your helper, GP or physiotherapist.',
                details: actions,
              }} />
              <Button variant="link" onClick={downloadChecklist}>Download checklist</Button>
            </div>
          )}
          <h4 className="mt-5 font-medium">Vision and walking</h4>
          <p className="mt-1 text-sm text-muted">
            {typeof results.dailySteps === 'number'
              ? `Your watch recorded ${Math.round(results.dailySteps).toLocaleString('en')} steps a day on average.`
              : 'You can also review your walking activity from the memory check-up.'}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
            <Button variant="link" onClick={() => goTo('vision')}>
              {typeof results.visionLogMar === 'number' ? 'Review vision check' : 'Check your vision'}
            </Button>
            <Button variant="link" onClick={() => goTo('watch')}>Review walking activity</Button>
          </div>
        </Card>
      </div>
      <Card className="space-y-3">
        <h3 className="text-xl font-medium">Continue with Alan</h3>
        {repeatedFalls && <p>{FALL_ADVICE}</p>}
        {fracture && <p>{BONE_ADVICE}</p>}
        {repeatedFalls || fracture ? (
          <AlanLinks guide={ALAN_MO} label="Mo and the Alan Clinic" />
        ) : (
          <>
            <p>If balance or walking is getting harder, Alan Map can help you find a physiotherapist and see the expected reimbursement.</p>
            <AlanLinks guide={ALAN_PHYSIO} label="Finding a physiotherapist with Alan" />
          </>
        )}
      </Card>
      <div className="flex flex-wrap gap-4 text-sm text-muted underline underline-offset-4">
        <a href={SOURCE}>Home safety advice from Assurance Maladie</a>
        <a href={CDC_SOURCE}>CDC home safety checklist</a>
      </div>
    </Screen>
  )
}

export default function FallPreventionScreen() {
  const { memberId } = useCheckup()
  return <FallPreventionCheck key={memberId} />
}
