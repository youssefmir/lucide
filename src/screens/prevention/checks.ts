export const PREVENTION_CHECKS = [
  { id: 'heart', title: 'Heart and blood pressure', description: 'Your resting pulse from the camera, then your blood pressure at home.' },
  { id: 'diabetes', title: 'Blood sugar', description: 'See which type 2 diabetes factors you can change.' },
  { id: 'sleep', title: 'Sleep', description: 'Keep a sleep diary and know what to tell your GP.' },
  { id: 'breathing', title: 'Breathing', description: 'Your breathing rate from the camera, then the symptoms that last.' },
] as const

export function preventionCheck(fragment: string) {
  return PREVENTION_CHECKS.find((check) => check.id === fragment) ?? PREVENTION_CHECKS[0]
}
