// Issue 05: hear your future. A restaurant dinner, or the live mic, played through the median
// age-related hearing loss of ISO 7029:2000 between the member's age and a target age, then
// with hearing aids. The sound never leaves the browser.

import { useEffect, useRef, useState } from 'react'
import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { Button, Card, Chip, Label, LinkButton, NumberedItem, Screen, StatusDot, cx } from '../../ui'
import { ALAN_MAP } from '../../ui/alan'
import { StepNav } from '../../ui/StepNav'
import { Audiogram } from './Audiogram'
import { MicUnavailableError, createSimulatorEngine, type SimulatorEngine } from './engine'
import { EXTENDED_MAX_AGE } from './iso7029'
import { PlayButton, Segmented, Switch } from './parts'
import { PeerComparison } from './PeerComparison'
import { Spectrum } from './Spectrum'
import { useHearingProfile } from './profile'
import { BeepTest } from './BeepTest'
import { DEFAULT_TARGET_AGE, MAX_TARGET_AGE, personalLossDb, simulatedLossDb } from './rules'
import { lineAt, useTranscript } from './transcript'

const CLIP_URL = '/audio/restaurant/dinner.mp3'
const TRANSCRIPT_URL = '/audio/restaurant/dinner.json'

type Source = 'dinner' | 'mic'
type Step = 'ears' | 'dinner' | 'next'
const STEPS: { id: Step; name: string }[] = [
  { id: 'ears', name: 'Your ears today' },
  { id: 'dinner', name: 'Dinner at 70' },
  { id: 'next', name: 'What to do' },
]

const SOURCES = [
  { value: 'dinner', label: 'The dinner' },
  { value: 'mic', label: 'Live mic' },
] as const

function micError(error: unknown): string {
  if (error instanceof MicUnavailableError) return "This browser can't open the mic here. Try Chrome on a laptop."
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'The mic is blocked. Allow it in the address bar, then try again.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No mic found. Plug one in, or listen to the dinner.'
  return "The mic didn't start. Try again, or listen to the dinner."
}

export default function HearingSimulatorScreen() {
  const { next, screen } = useNavigation()
  const { memberId, statuses, results, setResults } = useCheckup()
  const profile = useHearingProfile(memberId)
  const transcript = useTranscript(TRANSCRIPT_URL)

  // After the beep test, the simulation starts from the member's own ears (beeps.ts, rules.ts).
  const personal =
    results.hearingAge !== undefined && results.toneAge !== undefined
      ? { hearingAge: results.hearingAge, age: results.toneAge }
      : null
  const currentAge = Math.min(personal ? personal.age : profile.age, MAX_TARGET_AGE)
  const [chosenAge, setChosenAge] = useState(DEFAULT_TARGET_AGE)
  const targetAge = Math.min(MAX_TARGET_AGE, Math.max(currentAge, chosenAge))
  const [aided, setAided] = useState(false)
  const [source, setSource] = useState<Source>('dinner')
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [clipTime, setClipTime] = useState(0)
  const [showLines, setShowLines] = useState(false)
  const [step, setStepState] = useState<Step>(() => (results.hearingAge !== undefined ? 'dinner' : 'ears'))

  const engineRef = useRef<SimulatorEngine | null>(null)
  const engine = () => (engineRef.current ??= createSimulatorEngine())

  useEffect(() => {
    engine().preload(CLIP_URL)
    return () => {
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [])

  // The bank follows the slider and the switch, while the sound plays.
  const hearingAge = personal?.hearingAge
  useEffect(() => {
    engine().setLoss(
      hearingAge === undefined
        ? simulatedLossDb(profile.sex, currentAge, targetAge, aided)
        : personalLossDb(profile.sex, hearingAge, targetAge - currentAge, aided),
    )
  }, [profile.sex, currentAge, targetAge, aided, hearingAge])
  /** The age the ears will sound at the target age: their own age after the beep test. */
  const earsAt = (age: number) =>
    hearingAge === undefined ? age : Math.min(EXTENDED_MAX_AGE, hearingAge + (age - currentAge))

  // Leaving the section stops the sound, and above all the mic.
  useEffect(() => {
    if (screen !== 'hearing-simulator') stopAll()
  }, [screen])

  // The line being said, while the transcript is open.
  useEffect(() => {
    if (!playing || source !== 'dinner' || !showLines) return
    const timer = window.setInterval(() => setClipTime(engine().clipTime()), 200)
    return () => window.clearInterval(timer)
  }, [playing, source, showLines])

  function stopAll() {
    engineRef.current?.pauseClip()
    engineRef.current?.stopMic()
    setPlaying(false)
    setBusy(false)
  }

  function setStep(next: Step) {
    if (next !== 'dinner') stopAll()
    setStepState(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function choose(value: Source) {
    if (value === source) return
    stopAll()
    setError(null)
    setSource(value)
  }

  async function play() {
    setError(null)
    setBusy(true)
    try {
      setPlaying(await engine().playClip(CLIP_URL))
    } catch {
      setError("The dinner didn't load. Check your connection, then try again.")
    } finally {
      setBusy(false)
    }
  }

  function pause() {
    engine().pauseClip()
    setPlaying(false)
  }

  async function micOn() {
    setError(null)
    setBusy(true)
    try {
      setPlaying(await engine().startMic())
    } catch (e) {
      setError(micError(e))
    } finally {
      setBusy(false)
    }
  }

  function micOff() {
    engine().stopMic()
    setPlaying(false)
  }

  const later = targetAge > currentAge
  const people = profile.sex === 'female' ? 'women' : 'men'
  // After the beep test: the ears against the median of people the member's age, now and on the slider.
  const peerRows = [
    { label: 'Today', age: currentAge, ears: earsAt(currentAge) },
    ...(later ? [{ label: `At ${targetAge}`, age: targetAge, ears: earsAt(targetAge) }] : []),
  ]
  const sayingNow = playing && source === 'dinner' ? lineAt(transcript, clipTime) : null

  return (
    <Screen
      id="hearing-simulator"
      quiet="Dinner, at 70."
      title="Hear what you would miss."
      lede="Put on headphones. Five beeps measure your ears, then you hear a dinner as you would at 70."
      footer={<Button onClick={() => next('hearing-simulator')}>Done</Button>}
    >
      <StepNav label="Steps of the hearing check" steps={STEPS} current={step} onSelect={setStep} />

      {step === 'ears' && (
        <div className="mt-4 grid gap-6">
          <BeepTest
            sex={profile.sex}
            defaultAge={profile.age}
            result={personal}
            onDone={(r) => setResults({ toneThresholds: r.thresholds, hearingAge: r.hearingAge, toneAge: r.age })}
            aside={personal && <PeerComparison sex={profile.sex} rows={peerRows} />}
          />
          {personal && (
            <Button className="justify-self-start" onClick={() => setStep('dinner')}>
              Hear a dinner at {DEFAULT_TARGET_AGE}
            </Button>
          )}
        </div>
      )}

      {step === 'dinner' && (
        <div className="mt-4 grid gap-6">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <Card className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Label>Listen</Label>
                <Chip>Headphones on</Chip>
              </div>

              <Segmented label="What to listen to" options={SOURCES} value={source} onChange={choose} />

              {source === 'dinner' ? (
                <div className="flex flex-col gap-3">
                  <PlayButton playing={playing} disabled={busy} onClick={playing ? pause : play}>
                    {playing ? 'Pause the dinner' : busy ? 'Loading the dinner' : 'Play the dinner'}
                  </PlayButton>
                  <p className="text-sm font-light text-muted">Two friends order dinner in a busy restaurant. It loops, so move the slider while it plays.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="text-[15px] leading-relaxed font-light text-muted">
                    Wired headphones only. The mic plays straight into your ears, so speakers would howl and Bluetooth lags.
                  </p>
                  <PlayButton playing={playing} disabled={busy} onClick={playing ? micOff : micOn}>
                    {playing ? 'Turn the mic off' : busy ? 'Opening the mic' : 'Turn the mic on'}
                  </PlayButton>
                  <p className="text-sm font-light text-muted">The sound stays in your browser. Nothing is recorded or sent.</p>
                </div>
              )}

              {error && (
                <p role="alert" className="flex items-center gap-2 text-sm">
                  <StatusDot status="orange" />
                  {error}
                </p>
              )}

              <div className="flex flex-col gap-2 border-t border-line pt-6">
                <label htmlFor="hearing-age" className="flex items-end justify-between gap-4">
                  <Label>Hear it at</Label>
                  <span className="text-5xl leading-none font-medium tracking-[-0.04em] tabular-nums">{later ? targetAge : 'Today'}</span>
                </label>
                <input
                  id="hearing-age"
                  type="range"
                  min={currentAge}
                  max={MAX_TARGET_AGE}
                  step={1}
                  value={targetAge}
                  disabled={currentAge >= MAX_TARGET_AGE}
                  onChange={(e) => setChosenAge(Number(e.target.value))}
                  aria-valuetext={later ? `Age ${targetAge}` : 'Today'}
                  className="h-11 w-full cursor-pointer accent-ink disabled:cursor-not-allowed"
                />
                <div className="flex justify-between font-mono text-[11px] text-quiet uppercase">
                  <span>Today</span>
                  <span>{MAX_TARGET_AGE}</span>
                </div>
                {personal && later && (
                  <p className="pt-2 text-[15px] font-light text-muted">
                    At {targetAge}, your ears would sound like a typical {profile.sex === 'female' ? 'woman' : 'man'} of{' '}
                    {earsAt(targetAge)}.
                  </p>
                )}
              </div>

              <Switch checked={aided} onChange={setAided} hint="Hearing aids give back much of it.">
                With hearing aids
              </Switch>

              {source === 'dinner' && transcript.length > 0 && (
                <details className="text-sm" onToggle={(e) => setShowLines(e.currentTarget.open)}>
                  <summary className="cursor-pointer text-muted underline decoration-ink/25 underline-offset-4 hover:text-ink">
                    Show what they said
                  </summary>
                  <ol className="mt-3 flex flex-col gap-2">
                    {transcript.map((line, i) => (
                      <li
                        key={i}
                        className={cx(
                          'grid grid-cols-[4.5rem_1fr] gap-2 transition-colors',
                          sayingNow === null || sayingNow === i ? 'text-ink' : 'text-quiet',
                        )}
                      >
                        <span className="pt-0.5 font-mono text-[11px] text-quiet uppercase">{line.speaker}</span>
                        <span className="font-light">{line.text}</span>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </Card>

            {/* For the room: while one judge listens, everyone sees the high pitches fade. */}
            <Card className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <Label>See the sound</Label>
                <p className="text-2xl font-medium tracking-[-0.03em]">The orange is what you would lose.</p>
              </div>
              <Spectrum engine={engine} active={playing} />
            </Card>
          </div>

          <details className="border-t border-line pt-5">
            <summary className="w-fit cursor-pointer text-muted underline decoration-ink/25 underline-offset-4 hover:text-ink">How your hearing changes with age</summary>
            <div className="flex flex-col gap-5 pt-5">
              <div className="flex flex-col gap-1">
                <Label>What changes</Label>
                <p className="text-2xl font-medium tracking-[-0.03em]">High pitches fade first.</p>
              </div>
              <Audiogram
                sex={profile.sex}
                age={currentAge}
                targetAge={targetAge}
                ears={earsAt}
                aided={aided}
                peers={personal !== null}
              />
              <p className="text-sm leading-relaxed font-light text-muted">
                {personal ? (
                  <>
                    Curves from the ISO 7029 standard (2000 edition), matched to your beep test. The dashed line is the median
                    for {people} of {later ? targetAge : currentAge}.
                  </>
                ) : (
                  <>
                    Median loss compared with age 18, for {people}, from the ISO 7029 standard (2000 edition). Half of people hear
                    better than this, half worse. Today is {currentAge}, the middle of your age band.
                  </>
                )}
              </p>
            </div>
          </details>
          <Button className="justify-self-start" onClick={() => setStep('next')}>
            See what to do
          </Button>
        </div>
      )}

      {step === 'next' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="flex flex-col gap-3">
            <Label>Why it matters</Label>
            <p className="text-2xl leading-snug font-medium tracking-[-0.03em]">
              In people with hearing loss, wearing hearing aids is associated with a 19 % lower risk of long-term cognitive decline.
            </p>
            <p className="font-mono text-[11px] text-quiet uppercase">Yeo et al., JAMA Neurology 2023</p>
          </div>
          <div className="flex flex-col gap-4">
            {statuses.hearing !== 'unknown' && (
              <p className="flex items-center gap-2 text-[15px]">
                <StatusDot status={statuses.hearing} />
                {statuses.hearing === 'orange' ? 'Your hearing test points to an ENT check.' : 'Your hearing test looks good today.'}
              </p>
            )}
            <ol>
              <NumberedItem n={1} title="Book an ENT check.">
                Only an ENT doctor, or a GP trained in otology, can write a first prescription for hearing aids.
              </NumberedItem>
              <NumberedItem n={2} title="Class I hearing aids are €0 with Alan.">
                100 % Santé (France's zero out-of-pocket scheme) caps them at €950 per ear: €240 from the Sécurité sociale (public
                health insurance), €710 from Alan. You can renew them every 4 years.
              </NumberedItem>
            </ol>
            <div className="flex flex-col items-start gap-3">
              <LinkButton variant="secondary" href={ALAN_MAP}>
                Find an ENT on Alan Map
              </LinkButton>
              <p className="text-[15px] font-light text-muted">
                Alan Map lists ENT doctors with their fees and estimates your reimbursement before you book.
              </p>
            </div>
          </div>
        </div>
      )}
    </Screen>
  )
}
