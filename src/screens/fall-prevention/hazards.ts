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
  fabric: {
    label: 'Towel or clothing on the floor',
    why: 'A towel or loose fabric can slide underfoot or catch a shoe.',
    action: 'Put clothes and towels in a hamper beside the path.',
  },
  bag: {
    label: 'Bag or loose strap in the path',
    why: 'A low bag may be hard to see. A loose strap can catch a foot.',
    action: 'Put the bag and its straps on a hook or shelf you can reach.',
  },
  stool: {
    label: 'Low stool in the path',
    why: 'A low stool can be hard to see and leave too little room to pass with a walking aid.',
    action: 'Ask someone to move the stool away from the route you normally take.',
  },
  toy: {
    label: 'Toy or ball on the floor',
    why: 'A toy can catch your foot. A ball can roll under it.',
    action: 'Put toys and balls in a container away from the walking path.',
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
  stairEdge: {
    label: 'Hard to see a step or threshold',
    why: 'A sudden change in level is easier to miss when the edge blends into the floor.',
    action: 'Ask someone to mark step edges with a contrasting non-slip strip. Have uneven thresholds checked.',
  },
  stairRail: {
    label: 'Loose or missing stair rail',
    why: 'A handrail gives you a place to steady yourself when going up or down stairs.',
    action: 'Ask someone to repair or install a firmly fixed handrail.',
  },
  narrowPath: {
    label: 'Not enough room for my walking aid',
    why: 'Turning or squeezing around furniture makes it harder to use a walking aid steadily.',
    action: 'Ask someone to move the furniture so you can use your usual aid along the whole route.',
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
  toiletSupport: {
    label: 'Hard to stand up from the toilet',
    why: 'Standing from a low seat takes more effort. A towel rail can give way if you lean on it.',
    action: 'Ask about a fixed grab bar or a suitable raised toilet seat.',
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
  ['a runner rug on the floor', 'rug'],
  ['an extension cord across a walkway', 'cable'],
  ['a power strip on the floor', 'cable'],
  ['a storage box on the floor', 'object'],
  ['a stack of books on the floor', 'object'],
  ['a pair of sneakers left on the floor', 'shoes'],
  ['a crumpled towel on the floor', 'fabric'],
  ['clothing lying on the floor', 'fabric'],
  ['a laundry basket on the floor', 'bag'],
  ['a backpack or shopping bag on the floor', 'bag'],
  ['a small low stool on the floor', 'stool'],
  ['a low footstool in a walkway', 'stool'],
  ['a toy on the floor', 'toy'],
  ['a small round ball on the floor', 'toy'],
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
  object: 'Box or object',
  shoes: 'Shoes',
  fabric: 'Fabric',
  bag: 'Bag or basket',
  stool: 'Stool',
  toy: 'Toy or ball',
}

export interface Hazard {
  type: PhotoHazard
  box: Box
  mask?: HazardMask
}

export interface HazardMask {
  path: string
  width: number
  height: number
}

export const HAZARD_QUERIES = OBJECT_QUERIES.map(([label]) => label)
export const PHOTO_HAZARD_TYPES = Object.keys(PHOTO_LABELS) as PhotoHazard[]
export const ROOM_CHECKS = {
  Hallway: ['lighting', 'slippery', 'narrowPath', 'stairEdge', 'stairRail'],
  Bathroom: ['lighting', 'slippery', 'narrowPath', 'bathGrip', 'bathSupport', 'toiletSupport'],
} as const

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

const MIN_SCORE: Record<PhotoHazard, number> = {
  rug: 0.15, cable: 0.16, object: 0.13, shoes: 0.15,
  fabric: 0.26, bag: 0.24, stool: 0.22, toy: 0.26,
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
  for (const { label, box, score } of [...detections].sort((a, b) => b.score - a.score)) {
    const type = OBJECT_QUERIES.find(([query]) => query === label)?.[1]
    if (!type || strongest.has(type) || !Number.isFinite(score) || score < MIN_SCORE[type]
      || !Object.values(box).every(Number.isFinite)) continue
    const clamp = (value: number) => Math.min(1, Math.max(0, value))
    const xmin = clamp(box.xmin)
    const ymin = clamp(box.ymin)
    const xmax = clamp(box.xmax)
    const ymax = clamp(box.ymax)
    if (xmin >= xmax || ymin >= ymax) continue
    // The photo guide asks for a floor-level view. Small objects should not cover most of the scene.
    if (type === 'cable' && ymax < 0.32) continue
    if (type === 'fabric' || type === 'bag' || type === 'stool' || type === 'toy') {
      if (ymax < 0.33 || (xmax - xmin) * (ymax - ymin) > 0.24) continue
    }
    const clipped = { xmin, ymin, xmax, ymax }
    if ([...strongest.values()].some(({ box }) => overlaps(clipped, box))) continue
    strongest.set(type, { type, box: clipped })
  }
  return [...strongest.values()]
}

export type ScanRequest = { photo: File; hazards?: Hazard[] }
export type ScanResponse =
  | { status: 'scanning' }
  | { status: 'detected'; hazards: Hazard[] }
  | { status: 'segmenting' }
  | { status: 'done'; hazards: Hazard[] }
  | { status: 'failed' }
