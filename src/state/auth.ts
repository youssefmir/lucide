// Demo accounts, without React. There is no backend: accounts live in this browser's
// localStorage, with a salted SHA-256 of the password. Good enough for a demo, not for real users.
// Shared module: read-only for the other issues.

import { DEMO_MEMBERS, memberIdForEmail, normalizeEmail } from '../members'

export interface User {
  name: string
  email: string
  /** The Thryve member id behind the account. */
  memberId: string
  demo: boolean
}

interface StoredAccount {
  name: string
  email: string
  memberId: string
  passwordHash: string
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>

export const ACCOUNTS_KEY = 'lucide.accounts.v1'
export const SESSION_KEY = 'lucide.session.v1'
export const GUEST_USER: User = { name: 'Guest', email: '', memberId: 'guest', demo: false }

function browserStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

function read<T>(storage: Storage | undefined, key: string, fallback: T): T {
  try {
    const raw = storage?.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(storage: Storage | undefined, key: string, value: unknown): void {
  try {
    if (value === null) storage?.removeItem(key)
    else storage?.setItem(key, JSON.stringify(value))
  } catch {
    // Private mode or full storage: the session just isn't kept.
  }
}

export async function hashPassword(email: string, password: string): Promise<string> {
  const data = new TextEncoder().encode(`lucide:${normalizeEmail(email)}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function demoUser(memberId: string): User | null {
  const member = DEMO_MEMBERS.find((m) => m.memberId === memberId)
  return member ? { name: member.name, email: member.email, memberId: member.memberId, demo: true } : null
}

export function loadSession(storage: Storage | undefined = browserStorage()): User | null {
  const user = read<User | null>(storage, SESSION_KEY, null)
  return user && typeof user.name === 'string' && typeof user.memberId === 'string' ? user : null
}

export function saveSession(user: User | null, storage: Storage | undefined = browserStorage()): void {
  write(storage, SESSION_KEY, user)
}

export class AuthError extends Error {}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const MIN_PASSWORD = 8

export async function signUp(
  input: { name: string; email: string; password: string },
  storage: Storage | undefined = browserStorage(),
): Promise<User> {
  const name = input.name.trim().replace(/\s+/g, ' ')
  const email = normalizeEmail(input.email)
  if (!name) throw new AuthError('Enter your name.')
  if (!EMAIL.test(email)) throw new AuthError('Enter a valid email address.')
  if (input.password.length < MIN_PASSWORD) throw new AuthError(`Use at least ${MIN_PASSWORD} characters for your password.`)
  if (DEMO_MEMBERS.some((m) => m.email === email)) throw new AuthError('This is a demo account. Use the demo button.')

  const accounts = read<StoredAccount[]>(storage, ACCOUNTS_KEY, [])
  if (accounts.some((a) => a.email === email)) throw new AuthError('An account already uses this email. Sign in instead.')

  const account: StoredAccount = {
    name,
    email,
    memberId: memberIdForEmail(email),
    passwordHash: await hashPassword(email, input.password),
  }
  write(storage, ACCOUNTS_KEY, [...accounts, account])
  return { name, email, memberId: account.memberId, demo: false }
}

export async function signIn(
  input: { email: string; password: string },
  storage: Storage | undefined = browserStorage(),
): Promise<User> {
  const email = normalizeEmail(input.email)
  const account = read<StoredAccount[]>(storage, ACCOUNTS_KEY, []).find((a) => a.email === email)
  if (!account || account.passwordHash !== (await hashPassword(email, input.password))) {
    throw new AuthError('Wrong email or password.')
  }
  return { name: account.name, email: account.email, memberId: account.memberId, demo: false }
}
