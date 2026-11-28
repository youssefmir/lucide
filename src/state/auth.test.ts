import { describe, expect, it } from 'vitest'
import { AuthError, demoUser, loadSession, saveSession, signIn, signUp } from './auth'
import { DEMO_MEMBERS, isMemberId, memberIdForEmail } from '../members'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

describe('demo members', () => {
  it('are Marc (U0211) and Claire (U0875)', () => {
    expect(DEMO_MEMBERS.map((m) => [m.name, m.memberId])).toEqual([
      ['Marc Dubois', 'U0211'],
      ['Claire Moreau', 'U0875'],
    ])
    expect(demoUser('U0875')?.name).toBe('Claire Moreau')
    expect(demoUser('U0001')).toBeNull()
  })
})

describe('memberIdForEmail', () => {
  it('gives a valid Thryve id, always the same for the same email', () => {
    const id = memberIdForEmail('Jane.Doe@Example.com ')
    expect(isMemberId(id)).toBe(true)
    expect(memberIdForEmail('jane.doe@example.com')).toBe(id)
    expect(memberIdForEmail('marc.dubois@example.com')).toBe('U0211')
  })
})

describe('accounts', () => {
  it('signs up, then signs in with the same password only', async () => {
    const storage = memoryStorage()
    const user = await signUp({ name: ' Jane  Doe ', email: 'Jane@Example.com', password: 'correct horse' }, storage)
    expect(user).toMatchObject({ name: 'Jane Doe', email: 'jane@example.com', demo: false })
    expect(await signIn({ email: 'jane@example.com', password: 'correct horse' }, storage)).toEqual(user)
    await expect(signIn({ email: 'jane@example.com', password: 'wrong password' }, storage)).rejects.toThrow(AuthError)
    await expect(signIn({ email: 'nobody@example.com', password: 'correct horse' }, storage)).rejects.toThrow(AuthError)
  })

  it('never stores the password itself', async () => {
    const storage = memoryStorage()
    await signUp({ name: 'Jane', email: 'jane@example.com', password: 'correct horse' }, storage)
    expect(storage.getItem('lucide.accounts.v1')).not.toContain('correct horse')
  })

  it('refuses bad input and duplicates', async () => {
    const storage = memoryStorage()
    await expect(signUp({ name: '', email: 'a@b.co', password: '12345678' }, storage)).rejects.toThrow('name')
    await expect(signUp({ name: 'A', email: 'nope', password: '12345678' }, storage)).rejects.toThrow('email')
    await expect(signUp({ name: 'A', email: 'a@b.co', password: 'short' }, storage)).rejects.toThrow('8 characters')
    await signUp({ name: 'A', email: 'a@b.co', password: '12345678' }, storage)
    await expect(signUp({ name: 'B', email: 'A@B.co', password: '12345678' }, storage)).rejects.toThrow('already')
  })

  it('keeps the session', () => {
    const storage = memoryStorage()
    const user = demoUser('U0211')!
    saveSession(user, storage)
    expect(loadSession(storage)).toEqual(user)
    saveSession(null, storage)
    expect(loadSession(storage)).toBeNull()
  })
})
