export const HAZARD_GUIDANCE = {
  rug: {
    label: 'Rug or mat',
    why: 'A loose mat can slide. A raised edge can catch your foot or walking aid.',
    action: 'Remove a loose rug or replace it with a non-slip mat.',
  },
  cable: {
    label: 'Cable on the floor',
    why: 'A cable across the path can catch a foot or a walking-aid wheel.',
    action: 'Route the cable along the baseboard and secure it with a cable cover.',
  },
  object: {
    label: 'Object on the floor',
    why: 'A box or other object can narrow the path and make you step around it.',
    action: 'Move it out of the walking path.',
  },
  shoes: {
    label: 'Shoes or slippers in the way',
    why: 'Shoes left where you walk can catch your foot, especially in low light.',
    action: 'Keep shoes and slippers to one side of the walking path.',
  },
  lighting: {
    label: 'Hard to see at night',
    why: 'In low light, it is easier to miss an obstacle or step.',
    action: 'Add a light along the route you use at night.',
  },
  slippery: {
    label: 'Slippery floor',
    why: 'Your foot or a walking-aid tip can slide on a smooth or wet floor.',
    action: 'Ask someone to help you secure a non-slip surface.',
  },
  bathGrip: {
    label: 'Slippery shower or bath',
    why: 'Wet surfaces can make your feet slip as you step in or out.',
    action: 'Use a non-slip surface in the shower or bath.',
  },
  bathSupport: {
    label: 'Hard to step in or out',
    why: 'Stepping over the edge of a bath or shower can be harder without a stable handhold.',
    action: 'Ask someone to fit a grab bar by the shower or bath.',
  },
} as const

const OBJECT_QUERIES = [
  ['a floor rug', 'rug'],
  ['a loose floor mat', 'rug'],
  ['a woven bath mat on the floor', 'rug'],
  ['an electrical cord on the floor', 'cable'],
  ['a power cord', 'cable'],
  ['a black power cable', 'cable'],
  ['a cardboard box', 'object'],
  ['a cardboard box on the floor', 'object'],
  ['a shoe on the floor', 'shoes'],
  ['a pair of slippers on the floor', 'shoes'],
] as const

type PhotoHazard = (typeof OBJECT_QUERIES)[number][1]
type Box = { xmin: number; ymin: number; xmax: number; ymax: number }

export interface Detection {
  label: string
  score: number
  box: Box
}

export const PHOTO_LABELS: Record<PhotoHazard, string> = {
  rug: 'Mat',
  cable: 'Cable',
  object: 'Box',
  shoes: 'Shoes',
}

export interface Hazard {
  type: PhotoHazard
  box: Box
}

export const HAZARD_QUERIES = OBJECT_QUERIES.map(([label]) => label)
export const PHOTO_HAZARD_TYPES: readonly PhotoHazard[] = ['rug', 'cable', 'object', 'shoes']

export type Room = 'Hallway' | 'Bathroom'

export const EXAMPLES: Record<Room, { src: string; alt: string; hazards: Hazard[] }> = {
  Hallway: {
    src: '/images/fall-prevention-hallway.webp',
    alt: 'Example hallway with a rug, a power cable and a box on the floor.',
    hazards: [
      { type: 'rug', box: { xmin: 0.015, ymin: 0.53, xmax: 0.47, ymax: 0.92 } },
      { type: 'cable', box: { xmin: 0.48, ymin: 0.385, xmax: 0.77, ymax: 0.55 } },
      { type: 'object', box: { xmin: 0.435, ymin: 0.20, xmax: 0.585, ymax: 0.325 } },
    ],
  },
  Bathroom: {
    src: '/images/fall-prevention-bathroom.webp',
    alt: 'Example bathroom with a loose bath mat and slippers in the walking path.',
    hazards: [
      { type: 'rug', box: { xmin: 0.11, ymin: 0.66, xmax: 0.505, ymax: 0.945 } },
      { type: 'shoes', box: { xmin: 0.59, ymin: 0.545, xmax: 0.745, ymax: 0.65 } },
    ],
  },
}

function overlaps(a: Box, b: Box) {
  const width = Math.max(0, Math.min(a.xmax, b.xmax) - Math.max(a.xmin, b.xmin))
  const height = Math.max(0, Math.min(a.ymax, b.ymax) - Math.max(a.ymin, b.ymin))
  const intersection = width * height
  const area = (box: Box) => (box.xmax - box.xmin) * (box.ymax - box.ymin)
  return intersection / (area(a) + area(b) - intersection) > 0.55
}

// Keep the strongest match per checklist item and suppress competing labels on the same object.
export function toHazards(detections: Detection[]): Hazard[] {
  const strongest = new Map<PhotoHazard, Hazard>()
  for (const { label, box } of [...detections].sort((a, b) => b.score - a.score)) {
    const type = OBJECT_QUERIES.find(([query]) => query === label)?.[1]
    if (!type || strongest.has(type) || !Object.values(box).every(Number.isFinite)) continue
    const clamp = (value: number) => Math.min(1, Math.max(0, value))
    const xmin = clamp(box.xmin)
    const ymin = clamp(box.ymin)
    const xmax = clamp(box.xmax)
    const ymax = clamp(box.ymax)
    if (xmin >= xmax || ymin >= ymax) continue
    // Photos are framed around the floor. Ignore cable matches that end high above it.
    if (type === 'cable' && ymax < 0.32) continue
    const clipped = { xmin, ymin, xmax, ymax }
    if ([...strongest.values()].some(({ box }) => overlaps(clipped, box))) continue
    strongest.set(type, { type, box: clipped })
  }
  return [...strongest.values()]
}

export type ScanResponse =
  | { status: 'scanning' }
  | { status: 'done'; hazards: Hazard[] }
  | { status: 'failed' }
