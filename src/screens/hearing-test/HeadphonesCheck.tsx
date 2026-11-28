import { useEffect, useRef, useState } from 'react'
import { Button } from '../../ui'
import type { Ear, HearingAudio } from './audio'
import { COPY } from './copy'
import { Alert, Dot, StepTitle } from './parts'

type Phase = 'ready' | 'playing' | 'asking' | 'wrong' | 'passed'

const randomOrder = (): Ear[] => (Math.random() < 0.5 ? ['left', 'right'] : ['right', 'left'])

/**
 * Beeps in one ear, then in the other, in a random order: the listener taps the ear that heard
 * them. It checks that headphones are on, both sides work, and left is left.
 */
export function HeadphonesCheck({ audio, onPassed }: { audio: () => HearingAudio; onPassed: () => void }) {
  const [order, setOrder] = useState(randomOrder)
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState<Phase>('ready')
  const [error, setError] = useState<string | null>(null)
  const playback = useRef<AbortController | null>(null)

  useEffect(() => () => playback.current?.abort(), [])

  useEffect(() => {
    if (phase !== 'passed') return
    const timer = window.setTimeout(onPassed, 900)
    return () => window.clearTimeout(timer)
  }, [phase, onPassed])

  async function play(ear: Ear, delay?: number) {
    playback.current?.abort()
    const controller = new AbortController()
    playback.current = controller
    setError(null)
    let engine: HearingAudio
    try {
      engine = audio()
    } catch {
      setError(COPY.noAudio)
      return
    }
    setPhase('playing')
    try {
      await engine.playBeeps(ear, { signal: controller.signal, delay })
      if (!controller.signal.aborted) setPhase('asking')
    } catch {
      if (controller.signal.aborted) return
      setError(COPY.soundFailed)
      setPhase('ready')
    }
  }

  function pick(ear: Ear) {
    playback.current?.abort()
    if (ear !== order[round]) {
      setPhase('wrong')
      return
    }
    if (round + 1 >= order.length) {
      setPhase('passed')
      return
    }
    setRound(round + 1)
    void play(order[round + 1], 0.4)
  }

  function retry() {
    const fresh = randomOrder()
    setOrder(fresh)
    setRound(0)
    void play(fresh[0])
  }

  const answering = phase === 'playing' || phase === 'asking'
  return (
    <div className="flex flex-col gap-6">
      <StepTitle title={COPY.headphones.title}>{COPY.headphones.text}</StepTitle>

      {phase === 'ready' && (
        <Button className="self-start" onClick={() => void play(order[round])}>
          {COPY.headphones.play}
        </Button>
      )}

      {answering && (
        <div className="flex flex-col gap-4">
          <p className="text-lg font-medium tracking-[-0.02em]">{COPY.headphones.which}</p>
          <div className="grid grid-cols-2 gap-3">
            {(['left', 'right'] as const).map((ear) => (
              <Button
                key={ear}
                variant="secondary"
                className="h-16 w-full justify-center text-lg"
                onClick={() => pick(ear)}
              >
                {ear === 'left' ? COPY.headphones.left : COPY.headphones.right}
              </Button>
            ))}
          </div>
          <Button variant="link" className="self-start" onClick={() => void play(order[round])}>
            {COPY.headphones.again}
          </Button>
        </div>
      )}

      {phase === 'wrong' && (
        <div className="flex flex-col gap-4">
          <Alert>{COPY.headphones.wrong}</Alert>
          <Button className="self-start" onClick={retry}>
            {COPY.headphones.retry}
          </Button>
        </div>
      )}

      {phase === 'passed' && (
        <p role="status" className="flex items-center gap-3 text-lg font-medium tracking-[-0.02em]">
          <Dot status="green" />
          {COPY.headphones.passed}
        </p>
      )}

      {error && <Alert>{error}</Alert>}
    </div>
  )
}
