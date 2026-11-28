// The demo members and how an account maps to a Thryve watch profile.
// Shared module: read-only for the other issues.
//
// The names are fictional. The watch data behind them is Thryve's synthetic data set:
// U0211 is a man aged 50 to 59 with a Garmin, U0875 a woman aged 50 to 59 with a Fitbit (spec).

export interface DemoMember {
  /** The Thryve member id behind the account. */
  memberId: string
  name: string
  email: string
  sex: 'male' | 'female'
  ageBand: string
  device: string
}

export const DEMO_MEMBERS: readonly DemoMember[] = [
  { memberId: 'U0211', name: 'Marc Dubois', email: 'marc.dubois@example.com', sex: 'male', ageBand: '50-59', device: 'Garmin' },
  { memberId: 'U0875', name: 'Claire Moreau', email: 'claire.moreau@example.com', sex: 'female', ageBand: '50-59', device: 'Fitbit' },
]

/** The Thryve data set has 1,000 members, U0001 to U1000. */
export const THRYVE_MEMBER_COUNT = 1000

export function isMemberId(value: unknown): value is string {
  return typeof value === 'string' && /^U\d{4}$/.test(value) && Number(value.slice(1)) >= 1 && Number(value.slice(1)) <= THRYVE_MEMBER_COUNT
}

/**
 * A new account gets a watch profile from the Thryve data set, always the same one for the same
 * email (FNV-1a hash). In the real product, this is the member's own watch through the Thryve API.
 */
export function memberIdForEmail(email: string): string {
  const demo = DEMO_MEMBERS.find((m) => m.email === normalizeEmail(email))
  if (demo) return demo.memberId
  let hash = 0x811c9dc5
  for (const char of normalizeEmail(email)) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return `U${String((hash % THRYVE_MEMBER_COUNT) + 1).padStart(4, '0')}`
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/** "Marc Dubois" → "Marc". */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name
}

/** "Marc Dubois" → "MD". */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}
