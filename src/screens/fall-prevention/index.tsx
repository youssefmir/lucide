// Falls and mobility, as a guided check, one step per screen: the chair test first (a picture of the
// move, a countdown, a big counter), then two questions, then a photo of the hallway, then one next
// step. Sources: Assurance Maladie and the CDC's STEADI for the advice, Warden et al. 2022 for the
// chair-rise norms (docs/FACTS.md, section 16).

import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import { comparisonRows, tableFor, typicalOf } from '../../ageNorms'
import { useCheckup } from '../../state/CheckupContext'
import { useMemberAgeSex } from '../../state/memberAgeSex'
import { useNavigation } from '../../navigation'
import { Button, Screen, cx } from '../../ui'
import { AlanLinks, ALAN_MO, ALAN_PHYSIO } from '../../ui/alan'
import { AddToSummary } from '../../ui/AddToSummary'
import { downloadText } from '../../ui/download'
import { EXAMPLES, HAZARD_GUIDANCE, PHOTO_HAZARD_TYPES, PHOTO_LABELS, ROOM_CHECKS, type Hazard, type Room, type ScanRequest, type ScanResponse } from './hazards'
import { ClaudeCheck } from './ClaudeCheck'
import { fallsDetails, fallsNextStep, type FallsHistory, type FallsInput } from './fallsPlan'
import { MobilityComparison } from './MobilityComparison'
import { MobilityTest } from './MobilityTest'
import { CHAIR_NORMS } from './norms'

const BONE_SOURCE = 'https://pubmed.ncbi.nlm.nih.gov/29254858/'
const EXAMPLE_AFTER = '/images/fall-prevention-hallway-after.webp'
const SOURCE = 'https://www.ameli.fr/assure/sante/bons-gestes/seniors/prevenir-chutes-personnes-agees'
const CDC_SOURCE = 'https://www.cdc.gov/steadi/pdf/steadi-brochure-checkforsafety-508.pdf'
const CHAIR_SOURCE = 'https://pubmed.ncbi.nlm.nih.gov/30312372/'
const TUG_SOURCE = 'https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-TUG-508.pdf'
const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type Step = 'chair' | 'questions' | 'home' | 'result'
const STEPS: Step[] = ['chair', 'questions', 'home', 'result']
const STEP_NAMES: Record<Step, string> = { chair: 'Chair test', questions: 'Two questions', home: 'Your hallway', result: 'Next step' }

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

/** One question, its answers as rows between hairlines. */
function Question<T extends string | boolean>({ title, options, value, onAnswer }: {
  title: string
  options: [T, string][]
  value: T | undefined
  onAnswer: (answer: T) => void
}) {
  return (
    <fieldset className="max-w-xl">
      <legend className="text-2xl font-medium tracking-[-0.03em] text-balance">{title}</legend>
      <div className="mt-5 border-t border-line">
        {options.map(([answer, label]) => (
          <button
            key={String(answer)}
            type="button"
            aria-pressed={value === answer}
            onClick={() => onAnswer(answer)}
            className={cx(
              'flex min-h-14 w-full items-center justify-between gap-4 border-b border-line py-3 text-left text-lg transition-colors',
              value === answer ? 'text-ink' : 'text-ink/80 hover:text-ink',
            )}
          >
            {label}
            <span
              aria-hidden
              className={cx('size-5 shrink-0 rounded-full border-2', value === answer ? 'border-ink bg-ink shadow-[inset_0_0_0_3px_#fff]' : 'border-line')}
            />
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function FallPreventionCheck() {
  const { goTo } = useNavigation()
  const { results, setResults } = useCheckup()
  const { sex, age, known } = useMemberAgeSex()
  const [step, setStep] = useState<Step>(() =>
    results.chairRiseSeconds !== undefined || results.chairRiseUnfinished ? (results.fallsPastYear ? 'result' : 'questions') : 'chair',
  )
  const [question, setQuestion] = useState(0)
  const [walkTest, setWalkTest] = useState(false)
  const [room, setRoom] = useState<Room>('Hallway')
  const [photoUrl, setPhotoUrl] = useState<string>()
  const [photoFile, setPhotoFile] = useState<File>()
  const [before, setBefore] = useState<{ url: string; file: File }>()
  const [showExampleAfter, setShowExampleAfter] = useState(false)
  const [hazards, setHazards] = useState<Hazard[]>([])
  const [phase, setPhase] = useState<Phase>('complete')
  const [fileError, setFileError] = useState('')
  const [confirmed, setConfirmed] = useState<Set<HazardType>>(() => new Set())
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

  const chairRows = known && results.chairRiseSeconds !== undefined ? comparisonRows(tableFor(CHAIR_NORMS, sex), age, results.chairRiseSeconds) : []
  const falls: FallsInput = {
    chairSeconds: results.chairRiseSeconds,
    chairUnfinished: results.chairRiseUnfinished,
    chairCamera: results.chairRiseCamera,
    typicalAt70: typicalOf(chairRows, 'later'),
    tugSeconds: results.tugSeconds,
    fallsPastYear: results.fallsPastYear,
    fracture: results.lowImpactFracture,
    hazards: [...confirmed],
  }
  const next = fallsNextStep(falls)
  const details = fallsDetails(falls)
  const stepIndex = STEPS.indexOf(step)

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
    downloadText('lucide-falls.txt', ['My falls check', '', `Next step: ${next.action}`, '', ...details.map((item) => `- ${item}`), '', SOURCE, CDC_SOURCE])
  }

  function answerFalls(answer: FallsHistory) {
    setResults({ fallsPastYear: answer })
    setQuestion(1)
  }

  function answerFracture(answer: boolean) {
    setResults({ lowImpactFracture: answer })
    setStep('home')
  }

  return (
    <Screen
      id="fall-prevention"
      title="Falls and mobility"
      lede="The chair test first, then two questions and a photo of your hallway."
      footer={
        step === 'result' ? (
          <Button variant="secondary" onClick={() => goTo('result')}>My summary</Button>
        ) : (
          <Button variant="secondary" onClick={() => setStep('result')}>Skip to my next step</Button>
        )
      }
    >
      <nav aria-label="Steps of the falls check">
        <p className="text-sm sm:hidden">
          <span className="font-medium">{STEP_NAMES[step]}</span>
          <span className="text-muted">, step {stepIndex + 1} of {STEPS.length}</span>
        </p>
        <ol className="hidden flex-wrap gap-x-6 gap-y-2 text-sm sm:flex">
          {STEPS.map((id, i) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => setStep(id)}
                aria-current={step === id ? 'step' : undefined}
                className={cx('min-h-8 transition-colors', step === id ? 'font-medium text-ink' : 'text-muted hover:text-ink')}
              >
                <span className="tabular-nums">{i + 1}</span> {STEP_NAMES[id]}
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }} />
        </div>
      </nav>

      <div className="mt-8">
        {step === 'chair' && (
          results.chairRiseSeconds !== undefined || results.chairRiseUnfinished ? (
            <div className="grid gap-8">
              <div>
                <p className="text-muted">Five chair rises</p>
                {results.chairRiseSeconds !== undefined ? (
                  <p className="mt-1 text-6xl font-semibold tracking-[-0.05em] tabular-nums">
                    {results.chairRiseSeconds.toFixed(1)}
                    <span className="ml-2 text-3xl font-medium text-muted">seconds</span>
                  </p>
                ) : (
                  <p className="mt-1 text-3xl font-medium tracking-[-0.03em]">Not finished. That is worth telling your GP.</p>
                )}
              </div>
              {results.chairRiseSeconds !== undefined && <MobilityComparison test="chair" seconds={results.chairRiseSeconds} />}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <Button onClick={() => setStep('questions')}>Next</Button>
                <Button variant="link" onClick={() => setResults({ chairRiseSeconds: undefined, chairRiseUnfinished: undefined, chairRiseCamera: undefined })}>
                  Do it again
                </Button>
              </div>
            </div>
          ) : (
            <MobilityTest
              test="chair"
              onDone={(outcome) => setResults({ chairRiseSeconds: outcome.seconds, chairRiseUnfinished: outcome.seconds === undefined || undefined, chairRiseCamera: outcome.camera })}
            />
          )
        )}

        {step === 'questions' && (
          <div className="grid gap-6">
            {question === 0 ? (
              <Question<FallsHistory>
                title="Have you fallen in the past year?"
                value={results.fallsPastYear}
                onAnswer={answerFalls}
                options={[['none', 'No'], ['once', 'Yes, once'], ['repeated', 'Yes, more than once']]}
              />
            ) : (
              <Question<boolean>
                title="Have you broken a bone after a minor bump or a fall from standing height?"
                value={results.lowImpactFracture}
                onAnswer={answerFracture}
                options={[[false, 'No'], [true, 'Yes']]}
              />
            )}
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Button variant="link" onClick={() => (question === 0 ? setStep('chair') : setQuestion(0))}>Back</Button>
              <span className="text-sm text-muted">Question {question + 1} of 2</span>
            </div>
          </div>
        )}

        {step === 'home' && (
          <div className="grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="min-w-0">
              <h2 className="text-2xl font-medium tracking-[-0.03em]">Clear the path before you trip</h2>
              <p className="mt-2 text-muted">Take a photo of a passage you use every day, floor in view. Lucide marks what to move.</p>
              <fieldset className="mt-5 mb-4 flex flex-wrap items-center gap-2">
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
              {(example && room === 'Hallway' && showExampleAfter || before && photoUrl && before.file !== photoFile) && (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {[
                    ['Before', example ? EXAMPLES.Hallway.src : before?.url],
                    ['After', example ? EXAMPLE_AFTER : photoUrl],
                  ].map(([label, src]) => (
                    <figure key={label}>
                      <img alt={`${label} photo of the walking path`} src={src} className="aspect-[4/3] w-full rounded-xl bg-white object-contain" />
                      <figcaption className="mt-1 text-sm text-muted">{label}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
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
                <Button onClick={() => filePicker.current?.click()}>Take or choose a photo</Button>
              </div>
              <p className="text-sm text-muted">Your photo stays in this browser unless you ask Claude.</p>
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
              {!busy && (
                <details>
                  <summary className="w-fit cursor-pointer text-sm text-muted underline decoration-ink/25 underline-offset-4 hover:text-ink">Check the rest by hand</summary>
                  <div className="mt-1">
                    {[...unmarkedTypes, ...ROOM_CHECKS[room]].map((type) => (
                      <ChecklistItem key={type} type={type} active={confirmed.has(type)} onChange={() => toggle(type)} />
                    ))}
                  </div>
                </details>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Button onClick={() => setStep('result')}>Next</Button>
                <Button variant="link" onClick={() => setStep('questions')}>Back</Button>
              </div>
            </div>
          </div>
        )}

        {step === 'result' && (
          <div className="grid max-w-3xl gap-10">
            <div>
              <p className="text-muted">Your next step</p>
              <p className="mt-2 text-[28px] leading-[1.2] font-medium tracking-[-0.03em] text-balance">{next.action}</p>
              {next.service === 'mo' && <div className="mt-5"><AlanLinks guide={ALAN_MO} label="Mo and the Alan Clinic" /></div>}
              {next.service === 'physio' && (
                <div className="mt-5 space-y-3">
                  <p className="text-muted">Alan Map finds a physiotherapist near you and shows the expected reimbursement.</p>
                  <AlanLinks guide={ALAN_PHYSIO} label="Finding a physiotherapist with Alan" />
                </div>
              )}
            </div>

            {details.length > 0 ? (
              <div>
                <h3 className="text-xl font-medium">What you noted</h3>
                <ul className="mt-3">
                  {details.map((line) => (
                    <li key={line} className="border-b border-line py-3">{line}</li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <AddToSummary topic="falls" note={{ action: next.action, details, ...(next.urgent && { urgent: true as const }) }} />
                  <Button variant="link" onClick={downloadChecklist}>Download the checklist</Button>
                </div>
              </div>
            ) : (
              <Button className="justify-self-start" onClick={() => setStep('chair')}>Start with the chair test</Button>
            )}

            <div className="border-t border-line pt-6">
              {walkTest ? (
                results.tugSeconds !== undefined ? (
                  <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                    <p className="text-xl font-medium">Timed Up and Go: {results.tugSeconds.toFixed(1)} seconds</p>
                    <Button variant="link" onClick={() => setResults({ tugSeconds: undefined })}>Do it again</Button>
                  </div>
                ) : (
                  <MobilityTest test="walk" onDone={(outcome) => outcome.seconds !== undefined && setResults({ tugSeconds: outcome.seconds })} />
                )
              ) : (
                <Button variant="link" onClick={() => setWalkTest(true)}>
                  {results.tugSeconds !== undefined ? `Timed Up and Go: ${results.tugSeconds.toFixed(1)} seconds` : 'One more test, with 3 metres of floor: Timed Up and Go'}
                </Button>
              )}
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              <a className="underline decoration-ink/25 underline-offset-4 hover:text-ink" href={SOURCE}>Assurance Maladie on falls</a>
              <a className="underline decoration-ink/25 underline-offset-4 hover:text-ink" href={CDC_SOURCE}>CDC home safety checklist</a>
              <a className="underline decoration-ink/25 underline-offset-4 hover:text-ink" href={CHAIR_SOURCE}>About the chair test</a>
              <a className="underline decoration-ink/25 underline-offset-4 hover:text-ink" href={TUG_SOURCE}>About Timed Up and Go</a>
              {results.lowImpactFracture && <a className="underline decoration-ink/25 underline-offset-4 hover:text-ink" href={BONE_SOURCE}>Evidence on fracture prevention</a>}
            </div>
          </div>
        )}
      </div>
    </Screen>
  )
}

export default function FallPreventionScreen() {
  const { memberId } = useCheckup()
  return <FallPreventionCheck key={memberId} />
}
