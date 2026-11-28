export interface Landmark {
  x: number
  y: number
  z: number
  visibility?: number
}

export const POSE_SIDES = [[11, 23, 25, 27], [12, 24, 26, 28]] as const
export type Posture = 'seated' | 'upright' | 'moving' | 'unseen'

function angle(a: Landmark, b: Landmark, c: Landmark) {
  const u = [a.x - b.x, a.y - b.y, a.z - b.z]
  const v = [c.x - b.x, c.y - b.y, c.z - b.z]
  const length = Math.hypot(...u) * Math.hypot(...v)
  if (length < 0.001) return NaN
  const cosine = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / length
  return Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI
}

// These are tracking thresholds for the prototype. The test reports time, with no clinical score.
export function chairPosture(image: Landmark[], world: Landmark[]): Posture {
  const quality = (indices: readonly number[]) => Math.min(...indices.map((i) => {
    const p = image[i]
    if (!p || !world[i] || p.x < 0.025 || p.x > 0.975 || p.y < 0.025 || p.y > 0.975) return 0
    return p.visibility ?? 0
  }))
  const side = quality(POSE_SIDES[0]) >= quality(POSE_SIDES[1]) ? POSE_SIDES[0] : POSE_SIDES[1]
  if (quality(side) < 0.65) return 'unseen'
  const [shoulder, hip, knee, ankle] = side.map((i) => world[i])
  const kneeAngle = angle(hip, knee, ankle)
  const hipAngle = angle(shoulder, hip, knee)
  if (!Number.isFinite(kneeAngle) || !Number.isFinite(hipAngle)) return 'unseen'
  if (kneeAngle <= 116 && hipAngle <= 120) return 'seated'
  if (kneeAngle >= 153 && hipAngle >= 151) return 'upright'
  return 'moving'
}

type Endpoint = 'seated' | 'upright'
export interface ChairTrial {
  state: Endpoint
  candidate?: { state: Endpoint; since: number }
  startedAt: number
  lastVisible: number
  marks: number[]
  error?: 'framing' | 'time'
}

export function startChairTrial(now: number): ChairTrial {
  return { state: 'seated', startedAt: now, lastVisible: now, marks: [] }
}

export function trackChairTrial(trial: ChairTrial, posture: Posture, now: number): ChairTrial {
  if (trial.error || trial.marks.length >= 5) return trial
  if (now - trial.startedAt >= 90_000) return { ...trial, error: 'time' }
  if (now - trial.lastVisible > 1000) return { ...trial, error: 'framing' }
  const lastVisible = posture === 'unseen' ? trial.lastVisible : now
  if (posture === 'moving' || posture === 'unseen' || posture === trial.state) {
    return { ...trial, candidate: undefined, lastVisible }
  }

  if (trial.candidate?.state !== posture) {
    return { ...trial, candidate: { state: posture, since: now }, lastVisible }
  }

  if (now - trial.candidate.since < 140) return { ...trial, lastVisible }
  const mark = trial.candidate.since - trial.startedAt
  const expectedDuration = mark - (trial.marks.at(-1) ?? 0)
  return {
    ...trial, state: posture, candidate: undefined, lastVisible,
    marks: posture === 'upright' && expectedDuration >= 300 ? [...trial.marks, mark] : trial.marks,
  }
}
