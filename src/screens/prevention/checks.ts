export const PREVENTION_CHECKS = [
  { id: 'heart', title: 'Heart and blood pressure', description: 'Review your blood pressure readings from home.' },
  { id: 'diabetes', title: 'Blood sugar', description: 'Check factors linked to type 2 diabetes.' },
  { id: 'sleep', title: 'Sleep', description: 'Check your symptoms and keep a sleep diary.' },
  { id: 'breathing', title: 'Breathing', description: 'Prepare a summary of ongoing breathing symptoms.' },
] as const

export function preventionCheck(fragment: string) {
  return PREVENTION_CHECKS.find((check) => check.id === fragment) ?? PREVENTION_CHECKS[0]
}
