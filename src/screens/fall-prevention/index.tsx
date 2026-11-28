import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Card, Screen } from '../../ui'
import { downloadText } from '../../ui/download'
import { GP_GUIDE } from '../prevention/shared'
import { EXAMPLES, HAZARD_GUIDANCE, PHOTO_HAZARD_TYPES, type Hazard, type Room, type ScanResponse } from './hazards'
import { MobilityCheck } from './MobilityCheck'

const FALL_ADVICE = 'Tell your GP about the falls and ask for a fall assessment.'
const SOURCE = 'https://www.ameli.fr/assure/sante/bons-gestes/seniors/prevenir-chutes-personnes-agees'
const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type HazardType = keyof typeof HAZARD_GUIDANCE
type Phase = 'loading' | 'scanning' | 'complete' | 'failed'

const SCAN_MESSAGES: Record<Phase, string> = {
  loading: 'Downloading the photo checker. The first scan may take a while.',
  scanning: 'Looking for objects in your photo.',
  complete: '',
  failed: 'The photo check did not finish. Try another photo, or check your passage by hand.',
}

function ChecklistItem({ type, active, onChange }: {
  type: HazardType
  active: boolean
  onChange: () => void
}) {
  const { label, action } = HAZARD_GUIDANCE[type]
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-3">
      <input
        type="checkbox"
        checked={active}
        onChange={onChange}
        className="mt-0.5 size-5 shrink-0 accent-ink"
        aria-label={label}
      />
      <span>
        <span className="block font-medium">{label}</span>
        <span className="block text-sm text-muted">{action}</span>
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
          {hazards.map(({ type, box }) => (
            <rect
              key={type}
              x={box.xmin * 100}
              y={box.ymin * 100}
              width={(box.xmax - box.xmin) * 100}
              height={(box.ymax - box.ymin) * 100}
              stroke={confirmed.has(type) ? '#086342' : '#633b10'}
              fill={confirmed.has(type) ? '#27b67e' : '#fbb046'}
              fillOpacity="0.22"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </div>
      <figcaption className="mt-2 text-sm text-muted">
        {example ? 'Example photo with marked obstacles.' : 'The boxes show objects to verify in person.'}
      </figcaption>
    </figure>
  )
}

function FallPreventionCheck() {
  const { goTo } = useNavigation()
  const { results } = useCheckup()
  const [room, setRoom] = useState<Room>('Hallway')
  const [photoUrl, setPhotoUrl] = useState<string>()
  const [hazards, setHazards] = useState<Hazard[]>([])
  const [phase, setPhase] = useState<Phase>('complete')
  const [fileError, setFileError] = useState('')
  const [confirmed, setConfirmed] = useState<Set<HazardType>>(() => new Set())
  const [repeatedFalls, setRepeatedFalls] = useState<boolean>()
  const [mobilitySeconds, setMobilitySeconds] = useState<number>()
  const filePicker = useRef<HTMLInputElement>(null)
  const stopScan = useRef<() => void>(() => {})

  useEffect(() => () => stopScan.current(), [])
  useEffect(() => () => {
    if (photoUrl) URL.revokeObjectURL(photoUrl)
  }, [photoUrl])

  const example = !photoUrl
  const examplePhoto = EXAMPLES[room]
  const visibleHazards = example ? examplePhoto.hazards : hazards
  const unmarkedTypes = PHOTO_HAZARD_TYPES
    .filter((type) => !visibleHazards.some((hazard) => hazard.type === type))
  const busy = phase === 'loading' || phase === 'scanning'
  const actions: string[] = Array.from(confirmed, (type) => HAZARD_GUIDANCE[type].action)
  if (repeatedFalls) actions.push(FALL_ADVICE)
  if (mobilitySeconds !== undefined) actions.push(`Timed Up and Go · ${mobilitySeconds.toFixed(1)} seconds`)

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
    setFileError('')
    setConfirmed(new Set())
    setHazards([])
    setPhase('loading')

    try {
      const worker = new Worker(new URL('./detector.worker.ts', import.meta.url), { type: 'module' })
      const finish = (status: 'complete' | 'failed') => {
        stopScan.current()
        setPhase(status)
      }
      const deadline = window.setTimeout(() => finish('failed'), 120_000)
      stopScan.current = () => {
        window.clearTimeout(deadline)
        worker.terminate()
        stopScan.current = () => {}
      }
      worker.onmessage = ({ data }: MessageEvent<ScanResponse>) => {
        if (data.status === 'scanning') setPhase('scanning')
        if (data.status === 'done') {
          setHazards(data.hazards)
          finish('complete')
        }
        if (data.status === 'failed') finish('failed')
      }
      worker.onerror = () => finish('failed')
      worker.postMessage(photo)
    } catch {
      stopScan.current()
      setPhase('failed')
    }
  }

  function downloadChecklist() {
    downloadText('lucide-fall-prevention.txt', ['My fall prevention checklist', '', ...actions.map((item) => `- ${item}`), '', SOURCE])
  }

  return (
    <Screen
      id="fall-prevention"
      title="Prevent falls at home."
      lede="Choose a photo of a path you use often. Keep the floor in view, or ask someone to take a photo for you."
    >
      <Card className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0">
          <fieldset className="mb-4 flex flex-wrap gap-2">
            <legend className="mb-2 font-medium">Try an example</legend>
            {(['Hallway', 'Bathroom'] as const).map((option) => (
              <Button
                key={option}
                variant="secondary"
                aria-pressed={example && room === option}
                className={example && room === option ? 'border-ink' : undefined}
                onClick={() => showExample(option)}
              >
                {option}
              </Button>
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
          <p className="text-sm text-muted">Your photo stays in this browser.</p>
          <a className="self-start text-sm underline underline-offset-4" href="#mobility-check">Go to the mobility test</a>
          {fileError && <p role="alert" className="text-sm">{fileError}</p>}
          <div aria-live="polite">
            {phase !== 'complete' && <p className="text-sm">{SCAN_MESSAGES[phase]}</p>}
            {!example && phase === 'complete' && visibleHazards.length === 0 && (
              <p className="text-sm">No objects were marked. Check the path yourself using the list below.</p>
            )}
          </div>
          {visibleHazards.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="mb-2 font-medium">Which objects get in your way?</legend>
              {visibleHazards.map(({ type }) => (
                <ChecklistItem key={type} type={type} active={confirmed.has(type)} onChange={() => toggle(type)} />
              ))}
            </fieldset>
          )}
          {!example && !busy && unmarkedTypes.length > 0 && (
            <details>
              <summary className="cursor-pointer py-2 font-medium">Mark another object</summary>
              <div className="mt-1 space-y-2">
                {unmarkedTypes.map((type) => (
                  <ChecklistItem key={type} type={type} active={confirmed.has(type)} onChange={() => toggle(type)} />
                ))}
              </div>
            </details>
          )}
        </div>
      </Card>

      <MobilityCheck seconds={mobilitySeconds} onResult={setMobilitySeconds} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-xl font-medium">Check the route in person</h3>
          <div className="space-y-2">
            <ChecklistItem type="lighting" active={confirmed.has('lighting')} onChange={() => toggle('lighting')} />
            <ChecklistItem type="slippery" active={confirmed.has('slippery')} onChange={() => toggle('slippery')} />
          </div>
          {(room === 'Bathroom' || !example) && (
            <fieldset className="mt-4 space-y-2">
              <legend className="mb-2 font-medium">In the bathroom</legend>
              <ChecklistItem type="bathGrip" active={confirmed.has('bathGrip')} onChange={() => toggle('bathGrip')} />
              <ChecklistItem type="bathSupport" active={confirmed.has('bathSupport')} onChange={() => toggle('bathSupport')} />
            </fieldset>
          )}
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
          {repeatedFalls && (
            <p className="mt-2">
              {FALL_ADVICE}{' '}
              <a className="underline underline-offset-4" href={GP_GUIDE}>How to find a GP in Alan</a>
            </p>
          )}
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
            <Button variant="secondary" className="mt-4" onClick={downloadChecklist}>Download checklist</Button>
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
      <a className="self-start text-sm text-muted underline underline-offset-4" href={SOURCE}>
        Home safety advice from Assurance Maladie
      </a>
    </Screen>
  )
}

export default function FallPreventionScreen() {
  const { memberId } = useCheckup()
  return <FallPreventionCheck key={memberId} />
}
