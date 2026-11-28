import type { Answer } from '../../state/checkup'

export const HOME_PRESSURE_KEYS = {
  systolic: 'home_bp_systolic',
  diastolic: 'home_bp_diastolic',
} as const

export interface HomePressure {
  systolic: number
  diastolic: number
}

export function validPressure(systolic: unknown, diastolic: unknown): systolic is number {
  return typeof systolic === 'number' && typeof diastolic === 'number'
    && Number.isFinite(systolic) && Number.isFinite(diastolic)
    && systolic > diastolic && diastolic > 0
}

export function readHomePressure(answers: Record<string, Answer>): HomePressure | undefined {
  const systolic = answers[HOME_PRESSURE_KEYS.systolic]
  const diastolic = answers[HOME_PRESSURE_KEYS.diastolic]
  if (typeof diastolic === 'number' && validPressure(systolic, diastolic)) return { systolic, diastolic }
}

/** HAS / SFHTA home averages. See the heart check in docs/FACTS.md. */
export function pressureFollowUp({ systolic, diastolic }: HomePressure) {
  if (systolic >= 180 || diastolic >= 110) return 'urgent'
  if (systolic >= 135 || diastolic >= 85) return 'review'
  return 'routine'
}

// Assurance Maladie's 8-item FINDRISC form, including its separate 35–44 age band.
// The options contain score points, not estimates of an individual's probability.
export const DIABETES_FIELDS = {
  age: {
    label: 'Age group',
    options: [['Under 35', 0], ['35 to 44', 1], ['45 to 54', 2], ['55 to 64', 3], ['65 or older', 4]],
  },
  family: {
    label: 'Have any of your relatives been diagnosed with diabetes?',
    options: [['No', 0], ['Grandparent, aunt, uncle or cousin', 3], ['Parent, sibling or child', 5]],
  },
  waist: {
    label: 'Waist measurement at the navel',
    options: [['Below 94 cm for men or below 80 cm for women', 0], ['94 to 102 cm for men or 80 to 88 cm for women', 3], ['Above 102 cm for men or above 88 cm for women', 4]],
  },
  activity: {
    label: 'Do you usually get at least 30 minutes of physical activity each day?',
    options: [['Yes', 0], ['No', 2]],
  },
  diet: {
    label: 'How often do you eat fruit or vegetables?',
    options: [['Every day', 0], ['Less than daily', 1]],
  },
  medication: {
    label: 'Have you ever been prescribed medication for high blood pressure?',
    options: [['No', 0], ['Yes', 2]],
  },
  glucose: {
    label: 'Has a blood test ever shown high blood sugar?',
    options: [['No', 0], ['Yes', 5]],
  },
  bmi: {
    label: 'Body mass index (BMI)',
    options: [['Below 25', 0], ['25 to 30', 1], ['Above 30', 3]],
  },
} as const

export type DiabetesField = keyof typeof DIABETES_FIELDS
export const diabetesFields = Object.keys(DIABETES_FIELDS) as DiabetesField[]
export type DiabetesAnswers = Partial<Record<DiabetesField, number>>

export function bmiPoints(bmi: number) {
  if (bmi < 25) return 0
  if (bmi <= 30) return 1
  return 3
}

export function diabetesScore(answers: DiabetesAnswers): number | undefined {
  let total = 0
  for (const field of diabetesFields) {
    const points = answers[field]
    if (points === undefined || !DIABETES_FIELDS[field].options.some(([, value]) => value === points)) return
    total += points
  }
  return total
}

export function diabetesBand(score: number) {
  if (score < 7) return 'Low'
  if (score < 12) return 'Slightly elevated'
  if (score < 15) return 'Moderate'
  if (score <= 20) return 'High'
  return 'Very high'
}
