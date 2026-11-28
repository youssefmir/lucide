// The signed-in member, as a React context. Signing in switches the check-up to that member.
// Shared module: read-only for the other issues.
//
//   const { user, signIn, signUp, signInAsDemo, signOut } = useAuth()

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as auth from './auth'
import { useCheckup } from './CheckupContext'

export type { User } from './auth'

export interface Auth {
  user: auth.User | null
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  signInAsDemo: (memberId: string) => void
  continueAsGuest: () => void
  signOut: () => void
}

const AuthContext = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<auth.User | null>(() => auth.loadSession())
  const { setMember } = useCheckup()

  useEffect(() => {
    auth.saveSession(user)
    if (user) setMember(user.memberId)
  }, [user, setMember])

  const signIn = useCallback(async (email: string, password: string) => {
    setUser(await auth.signIn({ email, password }))
  }, [])
  const signUp = useCallback(async (name: string, email: string, password: string) => {
    setUser(await auth.signUp({ name, email, password }))
  }, [])
  const signInAsDemo = useCallback((memberId: string) => setUser(auth.demoUser(memberId)), [])
  const continueAsGuest = useCallback(() => setUser(auth.GUEST_USER), [])
  const signOut = useCallback(() => setUser(null), [])

  const value = useMemo(
    () => ({ user, signIn, signUp, signInAsDemo, continueAsGuest, signOut }),
    [user, signIn, signUp, signInAsDemo, continueAsGuest, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): Auth {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}
