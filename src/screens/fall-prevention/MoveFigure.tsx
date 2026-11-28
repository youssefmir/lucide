// A picture of the move, so the test needs few words. Chair rises: a figure that stands up from the
// chair and sits back down, in a loop (still, seated and standing side by side, when the member
// asks for less motion). Timed Up and Go: the chair, the 3-metre line and the way there and back.

import { useEffect, useState } from 'react'

const INK = '#1a1a1a'
const CHAIR = '#b9b4aa'

// One figure, two poses with the same points: foot tip, ankle, knee, hip, shoulder.
const SEATED = { body: 'M74 100 L64 100 L64 68 L40 68 L43 41', head: [46, 31], arms: [43, 49, 51, 48] }
const STANDING = { body: 'M74 100 L64 100 L64 82 L63 63 L63 37', head: [64, 27], arms: [63, 45, 71, 45] }

function prefersLessMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

function Chair() {
  return (
    <g stroke={CHAIR} strokeWidth={3.5} strokeLinecap="round" fill="none">
      <path d="M30 32 L30 70 L62 70" />
      <path d="M32 70 L32 100 M60 70 L60 100" />
    </g>
  )
}

function Pose({ pose, opacity = 1 }: { pose: typeof SEATED; opacity?: number }) {
  return (
    <g stroke={INK} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={opacity}>
      <path d={pose.body} />
      <circle cx={pose.head[0]} cy={pose.head[1]} r={7} fill={INK} stroke="none" />
      <path d={`M${pose.arms[0]} ${pose.arms[1]} L${pose.arms[2]} ${pose.arms[3]}`} />
    </g>
  )
}

/** The values of one attribute through the loop: seated, up, standing, down, seated. */
const loop = (seated: string | number, standing: string | number) => [seated, seated, standing, standing, seated].join(';')
const TIMES = '0;0.3;0.5;0.8;1'

function ChairRises() {
  const [still, setStill] = useState(false)
  useEffect(() => setStill(prefersLessMotion()), [])
  return (
    <svg viewBox="10 14 100 92" className="h-full w-full" role="img" aria-label="Stand up from the chair, arms crossed, then sit back down.">
      <line x1={14} x2={106} y1={101.5} y2={101.5} stroke="#d9d4ca" strokeWidth={2} strokeLinecap="round" />
      <Chair />
      {still ? (
        <>
          <Pose pose={SEATED} opacity={0.35} />
          <Pose pose={STANDING} />
        </>
      ) : (
        <g stroke={INK} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={SEATED.body}>
            <animate attributeName="d" dur="2.8s" repeatCount="indefinite" keyTimes={TIMES} values={loop(SEATED.body, STANDING.body)} />
          </path>
          <circle r={7} fill={INK} stroke="none" cx={SEATED.head[0]} cy={SEATED.head[1]}>
            <animate attributeName="cx" dur="2.8s" repeatCount="indefinite" keyTimes={TIMES} values={loop(SEATED.head[0], STANDING.head[0])} />
            <animate attributeName="cy" dur="2.8s" repeatCount="indefinite" keyTimes={TIMES} values={loop(SEATED.head[1], STANDING.head[1])} />
          </circle>
          <path d={`M${SEATED.arms[0]} ${SEATED.arms[1]} L${SEATED.arms[2]} ${SEATED.arms[3]}`}>
            <animate
              attributeName="d"
              dur="2.8s"
              repeatCount="indefinite"
              keyTimes={TIMES}
              values={loop(`M${SEATED.arms[0]} ${SEATED.arms[1]} L${SEATED.arms[2]} ${SEATED.arms[3]}`, `M${STANDING.arms[0]} ${STANDING.arms[1]} L${STANDING.arms[2]} ${STANDING.arms[3]}`)}
            />
          </path>
        </g>
      )}
    </svg>
  )
}

function UpAndGo() {
  return (
    <svg viewBox="0 10 220 96" className="h-full w-full" role="img" aria-label="From the chair, walk 3 metres to a line, turn, walk back and sit down.">
      <line x1={4} x2={216} y1={101.5} y2={101.5} stroke="#d9d4ca" strokeWidth={2} strokeLinecap="round" />
      <Chair />
      <Pose pose={SEATED} />
      <line x1={196} x2={196} y1={92} y2={106} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d="M80 82 L186 82 A9 9 0 0 1 186 64 L92 64" fill="none" stroke="#257de0" strokeWidth={2.5} strokeDasharray="5 6" strokeLinecap="round" />
      <path d="M98 58 L90 64 L98 70" fill="none" stroke="#257de0" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <text x={138} y={97} textAnchor="middle" fontSize={11} fill="#6b6b6b">
        3 metres
      </text>
    </svg>
  )
}

export function MoveFigure({ test }: { test: 'chair' | 'walk' }) {
  return test === 'chair' ? <ChairRises /> : <UpAndGo />
}
