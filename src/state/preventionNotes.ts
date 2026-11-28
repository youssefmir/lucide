// Snapshots added to the care summary at the member's request. These stay in the browser.

export const PREVENTION_TOPICS = {
  falls: 'Falls and mobility',
  pressure: 'Blood pressure',
  diabetes: 'Type 2 diabetes',
  sleep: 'Sleep diary',
  sleepBreathing: 'Breathing during sleep',
  breathing: 'Breathing symptoms',
  wearableActivity: 'Watch activity and sleep',
  wearableSleep: 'Watch sleep history',
} as const

export type PreventionTopic = keyof typeof PREVENTION_TOPICS

export interface PreventionNote {
  action: string
  details: string[]
  urgent?: true
}

export interface SavedPreventionNote extends PreventionNote {
  savedAt: number
}

export type PreventionNotes = Partial<Record<PreventionTopic, SavedPreventionNote>>

export function loadPreventionNotes(input: unknown): PreventionNotes | undefined {
  if (!input || typeof input !== 'object') return
  const raw = input as Partial<Record<PreventionTopic, Partial<SavedPreventionNote>>>
  const notes: PreventionNotes = {}
  for (const topic of Object.keys(PREVENTION_TOPICS) as PreventionTopic[]) {
    const note = raw[topic]
    if (note && typeof note.action === 'string' && Array.isArray(note.details)
      && note.details.every((line) => typeof line === 'string')
      && typeof note.savedAt === 'number' && Number.isFinite(note.savedAt)) {
      notes[topic] = {
        action: note.action,
        details: note.details,
        savedAt: note.savedAt,
        ...(note.urgent === true && { urgent: true }),
      }
    }
  }
  return notes
}
