// The care pathways of Lucide: for each lever, who to see, the Alan service behind the button,
// and what Alan covers. "The code decides, Claude writes": these facts, the template plan
// and the checks live here; Claude only turns them into text (server/routes/pathway.ts).
//
// Sources: the "Care pathways" table of the spec, itself drawn from docs/ALAN.md (Alan's
// services) and docs/FACTS.md (figures). Every Alan service named here is in docs/ALAN.md,
// every figure in docs/FACTS.md. One change from the spec table, to follow that rule: for
// depression and isolation, the button names what docs/ALAN.md says, psychologists reached
// through Alan Clinic.
//
// Pure module, no Node API: the result screen imports it for the cards and its own fallback.
// At runtime the server may only import from server/ and src/levers.ts (see the Dockerfile).

import {
  getLever,
  isLeverId,
  LEVER_IDS,
  priorityActions,
  type LeverId,
  type LeverStatus,
  type LeverStatuses,
} from '../src/levers.ts'

/** The raw results the plan may use. Numbers only: no audio, no video, no free text. */
export interface PathwayResults {
  /** Hearing threshold (speech reception threshold), in dB SNR. Lower is better. */
  hearingSrt?: number
  /** Visual acuity in logMAR. Lower is better; 0.3 is 5/10. */
  visionLogMar?: number
  /** Mean daily steps over the member's last 90 days of watch data. */
  dailySteps?: number
  /** Mean PM2.5 where the member lives, in µg/m³. */
  pm25Mean?: number
  /** Body mass index, from the height and weight answers. */
  bmi?: number
  /** PHQ-2 score, 0 to 6. */
  phq2?: number
}

export interface PathwayMember {
  sex?: 'male' | 'female'
  /** As in the Thryve data, e.g. "50-59". */
  ageBand?: string
}

/** The body of POST /api/pathway. */
export interface PathwayRequest {
  member: PathwayMember
  statuses: LeverStatuses
  /** The priority actions, in order: at most 3, never a green lever. */
  priorityActions: LeverId[]
  results: PathwayResults
}

export interface PathwayAction {
  leverId: LeverId
  title: string
  why: string
  steps: string[]
  alanCovers: string
  /** The button label. The result screen links it to the service's page (src/ui/alan.tsx). Empty when there is no Alan service to open. */
  cta: string
}

/** The answer of POST /api/pathway. */
export interface PathwayPlan {
  headline: string
  actions: PathwayAction[]
  /** Who wrote the text: Claude, or the template when Claude is unavailable. */
  source: 'claude' | 'template'
}

interface Template {
  /** What the member works on, after "Start with": "your hearing". */
  topic: string
  title: string
  steps: string[]
}

export interface Pathway {
  /** Who to see, shown on the card. */
  whoToSee: string
  /** The Alan service behind the button, as docs/ALAN.md names it. Empty when there is none. */
  service: string
  /** The button label, linked to the service's page on the result screen. Empty when there is no Alan service to open. */
  cta: string
  /** What Alan covers or offers, from docs/ALAN.md and docs/FACTS.md. */
  covers: string
  /** More facts Claude may use: what the services do, and figures from docs/FACTS.md. */
  facts: string[]
  /** The template plan, used when Claude is unavailable. */
  template: Record<'orange' | 'unknown', Template>
}

const CLINIC = 'In Alan Clinic, you chat or have a video consultation with a doctor, right in the Alan app.'
const CLINIC_PRESCRIPTIONS = 'Prescriptions, such as a blood test, come from a video consultation, never from the chat.'
const CLINIC_COVERS = 'Alan Clinic is in your Alan app: chat or video with a doctor, and prescriptions from a video consultation.'
const PRECISION =
  'Alan Precision is a blood test of more than 80 biomarkers, with a personal plan and medical follow-up, from €249.'
const MO = "Mo, Alan's AI assistant, helps you find the right specialist and books video consultations."
const MENTAL =
  'Espace Mental, the mental health space of the Alan app, has a one-week anti-stress program, and psychologists you reach through Alan Clinic.'
const MENTAL_COVERS =
  'Espace Mental, the mental health space of your Alan app, has a one-week anti-stress program and psychologists through Alan Clinic.'
const NOTHING_TO_BOOK = 'Nothing to book or pay: these are habits you can start today.'

/**
 * What Alan covers, in a few words, for the one-line summary under each action.
 * The full sentence is in `covers`; both come from docs/ALAN.md and docs/FACTS.md.
 */
export const COVERS_SHORT: Record<LeverId, string> = {
  hearing: 'Class I hearing aids at €0',
  vision: 'Class A glasses at €0',
  inactivity: 'Steps earn Alan Play points',
  ldl: 'A doctor by video in Alan Clinic',
  hypertension: 'A doctor by video in Alan Clinic',
  diabetes: 'A doctor by video in Alan Clinic',
  smoking: 'A doctor by video in Alan Clinic',
  alcohol: 'A doctor by video in Alan Clinic',
  depression: 'Psychologists through Alan Clinic',
  isolation: 'Psychologists through Alan Clinic',
  obesity: 'A dietitian chat in the Alan app',
  pollution: 'Nothing to pay',
  education: 'Nothing to pay',
  tbi: 'Nothing to pay',
}

/**
 * Who to see, in a few words, to follow "See": "An ENT doctor, or a GP…" → "an ENT doctor".
 * Null when there is nobody to see.
 */
export function whoToSeeShort(id: LeverId): string | null {
  const who = PATHWAYS[id].whoToSee.split(/[,.]/)[0].trim()
  if (who.startsWith('Nobody')) return null
  return who.replace(/^(An?|The) /, (article) => article.toLowerCase())
}

export const PATHWAYS: Record<LeverId, Pathway> = {
  hearing: {
    whoToSee: 'An ENT doctor, or a GP trained in otology. Only they can write a first prescription for hearing aids.',
    service: 'Alan Map',
    cta: 'Find an ENT on Alan Map',
    covers:
      "Alan contracts include the 100 % Santé baskets (France's zero out-of-pocket scheme), so class I hearing aids cost you €0. Their price is capped at €950 per ear: the Sécurité sociale (French public health insurance) pays €240 and Alan pays the other €710. You can renew them every 4 years.",
    facts: [
      'Alan Map finds doctors by specialty, shows their fees and estimates your reimbursement before the appointment.',
      MO,
    ],
    template: {
      orange: {
        topic: 'your hearing',
        title: 'Get your hearing checked',
        steps: [
          'Find an ENT doctor on Alan Map. It shows their fees and estimates your reimbursement before the appointment.',
          'Ask for a hearing assessment and, if you need them, a first prescription for hearing aids.',
          'Choose class I hearing aids: you pay €0 with 100 % Santé.',
        ],
      },
      unknown: {
        topic: 'a hearing check',
        title: 'Take the hearing test',
        steps: [
          'Take the Lucide hearing test, with headphones on.',
          'Unsure about your hearing? Find an ENT doctor on Alan Map.',
        ],
      },
    },
  },
  vision: {
    whoToSee: 'An ophthalmologist, for an eye exam.',
    service: 'Alan Shop',
    cta: 'Shop €0 glasses at Alan Shop',
    covers:
      "Alan contracts include the 100 % Santé baskets (France's zero out-of-pocket scheme), so class A glasses cost you €0. You can renew them every 2 years.",
    facts: [
      'Alan Shop has more than 100 frames in the app, with nothing to pay on most of them, lenses included. You need a valid prescription.',
      'Partner opticians (Krys, Optic 2000, Lissac and others) give 15 % off class B frames and up to 20 % off lenses.',
      'Alan Map finds ophthalmologists, shows their fees and estimates your reimbursement.',
      "Mo, Alan's AI assistant, follows up with you after an eye exam.",
    ],
    template: {
      orange: {
        topic: 'your eyesight',
        title: 'Book an eye exam',
        steps: [
          'Find an ophthalmologist on Alan Map. It shows their fees and estimates your reimbursement.',
          'Take your prescription to Alan Shop: most frames cost €0, lenses included.',
          'Mo follows up with you after the exam.',
        ],
      },
      unknown: {
        topic: 'an eye check',
        title: 'Take the vision test',
        steps: [
          'Take the Lucide vision test. Have a bank card ready to size your screen.',
          'Unsure about your eyesight? Find an ophthalmologist on Alan Map.',
        ],
      },
    },
  },
  inactivity: {
    whoToSee: 'Nobody: start walking.',
    service: 'Alan Play',
    cta: 'Join an Alan Play step challenge',
    covers: 'Alan Play turns your steps into points to spend in the Alan Shop.',
    facts: [
      'Alan Play has daily challenges and counts your steps, with points to spend in the Alan Shop.',
      'First goal: 3,826 steps a day, the minimal dose in a study of 78,430 UK adults (del Pozo Cruz, JAMA Neurology 2022). Then 9,826 steps a day, the optimal dose.',
    ],
    template: {
      orange: {
        topic: 'walking more',
        title: 'Walk a little more each day',
        steps: [
          'Join an Alan Play step challenge and earn points for the Alan Shop.',
          'Aim for 3,826 steps a day first, then 9,826.',
        ],
      },
      unknown: {
        topic: 'your step count',
        title: 'Count your steps',
        steps: ['Connect your watch so Lucide can read your steps.', 'Join an Alan Play step challenge.'],
      },
    },
  },
  ldl: {
    whoToSee: 'A GP, for a blood test.',
    service: 'Alan Clinic',
    cta: 'Book a video consultation at Alan Clinic',
    covers: CLINIC_COVERS,
    facts: [CLINIC, CLINIC_PRESCRIPTIONS, PRECISION],
    template: {
      orange: {
        topic: 'your cholesterol',
        title: 'Keep your cholesterol in check',
        steps: [
          'Book a video consultation at Alan Clinic to review your cholesterol.',
          'Ask for a blood test. The prescription comes from the video consultation.',
        ],
      },
      unknown: {
        topic: 'a cholesterol test',
        title: 'Get your cholesterol tested',
        steps: [
          'Book a video consultation at Alan Clinic and ask for a blood test.',
          'For a wider check, Alan Precision tests more than 80 biomarkers, from €249.',
        ],
      },
    },
  },
  hypertension: {
    whoToSee: 'A GP, for a blood-pressure check.',
    service: 'Alan Clinic',
    cta: 'Book a video consultation at Alan Clinic',
    covers: CLINIC_COVERS,
    facts: [CLINIC, CLINIC_PRESCRIPTIONS],
    template: {
      orange: {
        topic: 'your blood pressure',
        title: 'Keep your blood pressure in check',
        steps: [
          'Book a video consultation at Alan Clinic to review your blood pressure.',
          'Have it measured regularly, and share the readings with your doctor.',
        ],
      },
      unknown: {
        topic: 'a blood-pressure check',
        title: 'Get your blood pressure checked',
        steps: [
          'Have your blood pressure measured at your next GP visit.',
          'Questions before that? Book a video consultation at Alan Clinic.',
        ],
      },
    },
  },
  diabetes: {
    whoToSee: 'A GP, for a blood test.',
    service: 'Alan Clinic',
    cta: 'Book a video consultation at Alan Clinic',
    covers: CLINIC_COVERS,
    facts: [CLINIC, CLINIC_PRESCRIPTIONS, PRECISION],
    template: {
      orange: {
        topic: 'your diabetes care',
        title: 'Keep your diabetes in check',
        steps: [
          'Book a video consultation at Alan Clinic to review your treatment.',
          'Keep up your blood tests. The prescription comes from the video consultation.',
        ],
      },
      unknown: {
        topic: 'a blood sugar test',
        title: 'Get your blood sugar tested',
        steps: [
          'Book a video consultation at Alan Clinic and ask for a blood test.',
          'For a wider check, Alan Precision tests more than 80 biomarkers, from €249.',
        ],
      },
    },
  },
  depression: {
    whoToSee: 'A psychologist.',
    service: 'Espace Mental',
    cta: 'Find a psychologist via Alan Clinic',
    covers: MENTAL_COVERS,
    facts: [MENTAL],
    template: {
      orange: {
        topic: 'your mood',
        title: 'Talk to someone about how you feel',
        steps: [
          'Book a psychologist through Alan Clinic.',
          'Start the one-week anti-stress program in Espace Mental.',
        ],
      },
      unknown: {
        topic: 'your mood',
        title: 'Check in on your mood',
        steps: [
          'Answer the two mood questions in Lucide.',
          'Feeling low? Book a psychologist through Alan Clinic.',
        ],
      },
    },
  },
  isolation: {
    whoToSee: 'A psychologist, if reconnecting feels hard.',
    service: 'Espace Mental',
    cta: 'Find a psychologist via Alan Clinic',
    covers: MENTAL_COVERS,
    facts: [MENTAL],
    template: {
      orange: {
        topic: 'your social life',
        title: 'Make time for friends and family',
        steps: [
          'Plan a call or a visit with someone close to you, every week.',
          'If it feels hard, talk to a psychologist through Alan Clinic.',
        ],
      },
      unknown: {
        topic: 'your social life',
        title: 'Think about your social life',
        steps: [
          'Think about how often you see or talk to friends and family.',
          'If reconnecting feels hard, talk to a psychologist through Alan Clinic.',
        ],
      },
    },
  },
  smoking: {
    whoToSee: 'A GP.',
    service: 'Alan Clinic',
    cta: 'Book a video consultation at Alan Clinic',
    covers: CLINIC_COVERS,
    facts: [CLINIC, CLINIC_PRESCRIPTIONS],
    template: {
      orange: {
        topic: 'quitting smoking',
        title: 'Get help to quit smoking',
        steps: [
          'Book a video consultation at Alan Clinic to plan how you quit.',
          'Ask the doctor what can help you through the first weeks.',
        ],
      },
      unknown: {
        topic: 'the smoking question',
        title: 'Answer the smoking question',
        steps: [
          'Answer the smoking question in Lucide.',
          'Want to quit? Book a video consultation at Alan Clinic.',
        ],
      },
    },
  },
  alcohol: {
    whoToSee: 'A GP.',
    service: 'Alan Clinic',
    cta: 'Book a video consultation at Alan Clinic',
    covers: CLINIC_COVERS,
    facts: [
      CLINIC,
      'The Lancet Commission counts drinking as excessive above 21 UK units a week.',
    ],
    template: {
      orange: {
        topic: 'cutting down on alcohol',
        title: 'Cut down on alcohol',
        steps: [
          'Count your drinks for a week, in UK units.',
          'Book a video consultation at Alan Clinic to make a plan with a doctor.',
        ],
      },
      unknown: {
        topic: 'the alcohol question',
        title: 'Answer the alcohol question',
        steps: [
          'Answer the alcohol question in Lucide.',
          'Worried about how much you drink? Book a video consultation at Alan Clinic.',
        ],
      },
    },
  },
  obesity: {
    whoToSee: 'A dietitian.',
    service: 'the nutrition space',
    cta: 'Chat with a dietitian',
    covers: 'The nutrition space of your Alan app has a chat with dietitians.',
    facts: [
      'The nutrition space, one of the themed spaces of the Alan app, has a chat with dietitians.',
      'Alan Play has daily challenges and counts your steps, with points to spend in the Alan Shop.',
    ],
    template: {
      orange: {
        topic: 'your weight',
        title: 'Work towards a healthy weight',
        steps: [
          'Chat with a dietitian in the nutrition space of your Alan app.',
          'Move more with an Alan Play step challenge.',
        ],
      },
      unknown: {
        topic: 'your BMI',
        title: 'Check your BMI',
        steps: [
          'Enter your height and weight in Lucide.',
          'Questions about your weight? Chat with a dietitian in your Alan app.',
        ],
      },
    },
  },
  pollution: {
    whoToSee: 'Nobody: a few habits cut your exposure.',
    service: '',
    cta: '',
    covers: NOTHING_TO_BOOK,
    facts: [
      'The WHO guideline for fine particles (PM2.5) is an annual mean of 5 µg/m³ (WHO Air Quality Guidelines 2021).',
      'Habits that cut exposure: walk, run and cycle on quieter streets, away from heavy traffic. On days when the air is poor, move your workout indoors.',
    ],
    template: {
      orange: {
        topic: 'cleaner air',
        title: 'Breathe cleaner air',
        steps: [
          'Walk, run and cycle on quieter streets, away from heavy traffic.',
          'On days when the air is poor, move your workout indoors.',
        ],
      },
      unknown: {
        topic: 'the air where you live',
        title: 'Check the air where you live',
        steps: [
          'Tell Lucide your town to see the air quality there.',
          'Walk, run and cycle on quieter streets, away from heavy traffic.',
        ],
      },
    },
  },
  education: {
    whoToSee: 'Nobody: keep learning.',
    service: '',
    cta: '',
    covers: NOTHING_TO_BOOK,
    facts: ['Ways to keep learning: a language, an instrument, a new skill, books, a class or a club.'],
    template: {
      orange: {
        topic: 'learning something new',
        title: 'Keep learning something new',
        steps: ['Pick up a language, an instrument or a new skill.', 'Join a class or a club near you.'],
      },
      unknown: {
        topic: 'learning something new',
        title: 'Keep learning something new',
        steps: ['Pick up a language, an instrument or a new skill.', 'Join a class or a club near you.'],
      },
    },
  },
  tbi: {
    whoToSee: 'Nobody: protect your head.',
    service: '',
    cta: '',
    covers: NOTHING_TO_BOOK,
    facts: ['Ways to protect your head: a helmet on a bike, a scooter or skis, a seatbelt in the car, a home safe from falls.'],
    template: {
      orange: {
        topic: 'protecting your head',
        title: 'Protect your head',
        steps: ['Wear a helmet on a bike, a scooter or skis.', 'Buckle up in the car, and make your home safe from falls.'],
      },
      unknown: {
        topic: 'protecting your head',
        title: 'Protect your head',
        steps: ['Wear a helmet on a bike, a scooter or skis.', 'Buckle up in the car, and make your home safe from falls.'],
      },
    },
  },
}

// Formatting, shared by the screen, the prompt and the template.

const NBSP = '\u00a0'

/** "7.0 %", with a no-break space as in the rest of the app. */
export function formatShare(share: number): string {
  return `${share.toFixed(1)}${NBSP}%`
}

function formatNumber(value: number, decimals = 0): string {
  return value.toLocaleString('en-GB', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

/** Decimal acuity on the French /10 scale: logMAR 0.3 is about 5/10 (docs/FACTS.md, section 8d). */
export function acuityTenths(logMar: number): string {
  const tenths = Math.round(10 * 10 ** -logMar * 10) / 10
  return `${Number.isInteger(tenths) ? tenths.toFixed(0) : tenths.toFixed(1)}/10`
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

/** "7.0 % of dementia cases are linked to hearing loss." A population figure, never a personal risk. */
export function shareSentence(id: LeverId): string {
  const lever = getLever(id)
  return `${formatShare(lever.share)} of dementia cases are linked to ${lowerFirst(lever.label)}.`
}

export const LIFE_STAGES: Record<string, string> = {
  'early life': 'An early-life factor.',
  midlife: 'A midlife factor (18 to 65).',
  'late life': 'A late-life factor (over 65).',
}

/** How Lucide measures each lever, and the source of its rule. Shown in the lever panel. */
export const METHODS: Record<LeverId, string> = {
  hearing: 'Digits in noise, with headphones. Smits et al. 2004; French version, Jansen et al. 2010.',
  vision: 'Tumbling E chart, screen sized with a bank card. Threshold: WHO World report on vision, 2019.',
  inactivity: 'Steps from your watch, via Thryve. Doses: del Pozo Cruz et al., JAMA Neurology 2022.',
  pollution: 'Fine particles where you live (data Open-Meteo, CAMS). Guideline: WHO Air Quality Guidelines 2021.',
  obesity: 'Your height and weight. Threshold: the WHO definition of obesity.',
  depression: 'Two mood questions, the PHQ-2.',
  alcohol: 'Questionnaire. Threshold: Lancet Commission 2024, 21 UK units a week.',
  ldl: 'Your answer in the questionnaire.',
  isolation: 'Your answer in the questionnaire.',
  education: 'Your answer in the questionnaire.',
  tbi: 'Your answer in the questionnaire.',
  smoking: 'Your answer in the questionnaire.',
  diabetes: 'Your answer in the questionnaire.',
  hypertension: 'Your answer in the questionnaire.',
}

/** What the member said, for the levers that come from one questionnaire answer. */
const ANSWERS: Partial<Record<LeverId, Record<LeverStatus, string>>> = {
  ldl: {
    orange: 'A doctor has told you your cholesterol is high.',
    green: 'No doctor has told you your cholesterol is high.',
    unknown: "You don't know your cholesterol level yet.",
  },
  isolation: {
    orange: 'You see or talk to friends or family less than once a week.',
    green: 'You see or talk to friends or family at least once a week.',
    unknown: "We don't know yet how often you see friends or family.",
  },
  education: {
    orange: 'You stopped studying before the end of secondary school.',
    green: 'You studied to the end of secondary school, or beyond.',
    unknown: "We don't know yet when you stopped studying.",
  },
  tbi: {
    orange: 'You once had a head injury that knocked you out.',
    green: "You've never had a head injury that knocked you out.",
    unknown: "We don't know yet whether you've had a head injury that knocked you out.",
  },
  smoking: {
    orange: 'You smoke.',
    green: "You don't smoke.",
    unknown: "We don't know yet whether you smoke.",
  },
  diabetes: {
    orange: 'You have diabetes.',
    green: "You don't have diabetes.",
    unknown: "You don't know yet whether you have diabetes.",
  },
  hypertension: {
    orange: 'A doctor has told you your blood pressure is high.',
    green: 'No doctor has told you your blood pressure is high.',
    unknown: "You don't know your blood pressure yet.",
  },
  alcohol: {
    orange: 'You drink more than 21 UK units a week.',
    green: 'You drink 21 UK units a week or less.',
    unknown: "We don't know yet how much you drink.",
  },
  depression: {
    orange: "Your answers to the two mood questions say it's worth talking to someone.",
    green: 'Your answers to the two mood questions look fine.',
    unknown: "You haven't answered the two mood questions yet.",
  },
}

function hearingSentence(srt: number): string {
  const db = formatNumber(Math.abs(srt), 1)
  if (srt < 0) return `You followed the digits until they were ${db} dB quieter than the noise.`
  if (srt > 0) return `You needed the digits ${db} dB louder than the noise to follow them.`
  return 'You followed the digits until they were as loud as the noise.'
}

/** What Lucide measured for a lever, in the member's words. Used by the lever panel and the plan. */
export function describeMeasurement(id: LeverId, status: LeverStatus, results: PathwayResults): string {
  switch (id) {
    case 'hearing': {
      if (results.hearingSrt === undefined) {
        return status === 'unknown' ? "You haven't taken the hearing test yet." : 'From your hearing test.'
      }
      const verdict = status === 'orange' ? ' A hearing check is worth it.' : status === 'green' ? " That's good hearing for this test." : ''
      return hearingSentence(results.hearingSrt) + verdict
    }
    case 'vision': {
      if (results.visionLogMar === undefined) {
        return status === 'unknown' ? "You haven't taken the vision test yet." : 'From your vision test.'
      }
      const verdict =
        status === 'orange'
          ? ' Below 5/10, the WHO counts it as visual impairment.'
          : status === 'green'
            ? ' The WHO threshold for visual impairment is 5/10.'
            : ''
      return `Estimated eyesight: about ${acuityTenths(results.visionLogMar)}.${verdict}`
    }
    case 'inactivity': {
      if (results.dailySteps === undefined) return 'No steps from your watch yet.'
      const steps = formatNumber(Math.round(results.dailySteps))
      const verdict =
        results.dailySteps >= 9826
          ? " That's past the optimal dose of 9,826."
          : status === 'green'
            ? " That's past the first goal of 3,826. The optimal dose is 9,826."
            : ' The first goal is 3,826.'
      return `Your watch shows ${steps} steps a day on average.${verdict}`
    }
    case 'pollution': {
      if (results.pm25Mean === undefined) return "We haven't checked the air where you live yet."
      return `Fine particles (PM2.5) where you live average ${formatNumber(results.pm25Mean, 1)} µg/m³. The WHO guideline is 5 µg/m³.`
    }
    case 'obesity': {
      if (results.bmi === undefined || status === 'unknown') {
        return status === 'unknown'
          ? "We don't have your height and weight yet."
          : status === 'orange'
            ? 'Your BMI is in the range the WHO calls obesity.'
            : 'Your BMI is below the range the WHO calls obesity.'
      }
      const bmi = formatNumber(results.bmi, 1)
      return status === 'orange'
        ? `Your BMI is ${bmi}, in the range the WHO calls obesity.`
        : `Your BMI is ${bmi}, below the range the WHO calls obesity.`
    }
    default:
      return ANSWERS[id]?.[status] ?? ''
  }
}

// The request.

const STATUSES: readonly LeverStatus[] = ['green', 'orange', 'unknown']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function numberIn(value: unknown, min: number, max: number): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : undefined
}

/**
 * Reads the body of POST /api/pathway, keeping only what is valid. Statuses default to unknown,
 * results are plausible numbers only, and the priorities are recomputed when the ones given
 * are missing or invalid. Returns null when the body is not an object.
 */
export function parsePathwayRequest(body: unknown): PathwayRequest | null {
  if (!isRecord(body)) return null

  const statuses = Object.fromEntries(LEVER_IDS.map((id) => [id, 'unknown'])) as LeverStatuses
  if (isRecord(body.statuses)) {
    for (const [id, status] of Object.entries(body.statuses)) {
      if (isLeverId(id) && STATUSES.includes(status as LeverStatus)) statuses[id] = status as LeverStatus
    }
  }

  const given = Array.isArray(body.priorityActions) ? body.priorityActions : []
  const valid = [...new Set(given)].filter((id): id is LeverId => isLeverId(id) && statuses[id] !== 'green').slice(0, 3)

  const raw = isRecord(body.results) ? body.results : {}
  const results: PathwayResults = {
    hearingSrt: numberIn(raw.hearingSrt, -30, 30),
    visionLogMar: numberIn(raw.visionLogMar, -0.5, 2),
    dailySteps: numberIn(raw.dailySteps, 0, 100_000),
    pm25Mean: numberIn(raw.pm25Mean, 0, 500),
    bmi: numberIn(raw.bmi, 10, 80),
    phq2: Number.isInteger(raw.phq2) ? numberIn(raw.phq2, 0, 6) : undefined,
  }
  for (const key of Object.keys(results) as (keyof PathwayResults)[]) {
    if (results[key] === undefined) delete results[key]
  }

  const member: PathwayMember = {}
  if (isRecord(body.member)) {
    if (body.member.sex === 'male' || body.member.sex === 'female') member.sex = body.member.sex
    if (typeof body.member.ageBand === 'string' && /^\d{2}(-\d{2}|\+)$/.test(body.member.ageBand)) {
      member.ageBand = body.member.ageBand
    }
  }

  return {
    member,
    statuses,
    priorityActions: valid.length > 0 ? valid : priorityActions(statuses),
    results,
  }
}

// The template plan: the same structure as Claude's, built from the coded facts.

function templateFor(id: LeverId, status: LeverStatus): Template {
  return PATHWAYS[id].template[status === 'orange' ? 'orange' : 'unknown']
}

export function templateAction(request: PathwayRequest, id: LeverId): PathwayAction {
  const status = request.statuses[id]
  const template = templateFor(id, status)
  const measured = describeMeasurement(id, status, request.results)
  return {
    leverId: id,
    title: template.title,
    why: measured ? `${shareSentence(id)} ${measured}` : shareSentence(id),
    steps: [...template.steps],
    alanCovers: PATHWAYS[id].covers,
    cta: PATHWAYS[id].cta,
  }
}

const COUNT_WORDS = ['', 'one', 'two'] as const

export function templateHeadline(request: PathwayRequest): string {
  const [first, ...rest] = request.priorityActions
  if (!first) return 'All 14 levers are green.'
  const topic = templateFor(first, request.statuses[first]).topic
  if (rest.length === 0) return `Start with ${topic}.`
  return `Start with ${topic}, then the next ${COUNT_WORDS[rest.length]}.`
}

/** The plan without Claude, from the coded facts. The demo never breaks. */
export function templatePlan(request: PathwayRequest): PathwayPlan {
  return {
    headline: templateHeadline(request),
    actions: request.priorityActions.map((id) => templateAction(request, id)),
    source: 'template',
  }
}

/** Checks the shape of an answer of POST /api/pathway. */
export function isPathwayPlan(value: unknown): value is PathwayPlan {
  if (!isRecord(value) || typeof value.headline !== 'string' || !Array.isArray(value.actions)) return false
  if (value.source !== 'claude' && value.source !== 'template') return false
  return value.actions.every(
    (action) =>
      isRecord(action) &&
      isLeverId(action.leverId) &&
      ['title', 'why', 'alanCovers', 'cta'].every((key) => typeof action[key] === 'string') &&
      Array.isArray(action.steps) &&
      action.steps.every((step) => typeof step === 'string'),
  )
}
