// Sign in, create an account, or continue as one of the two demo members.

import { useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { DEMO_MEMBERS, initials } from '../members'
import { AuthError, MIN_PASSWORD } from '../state/auth'
import { useAuth } from '../state/AuthContext'
import { Button, HeroPicture, Label } from '../ui'

type Mode = 'sign-in' | 'sign-up'

function Field({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <input
        {...props}
        className="h-12 rounded-xl border border-line bg-pill px-4 text-base outline-none placeholder:text-quiet focus:border-ink"
      />
    </label>
  )
}

export function AuthScreen() {
  const { signIn, signUp, signInAsDemo, continueAsGuest } = useAuth()
  const [mode, setMode] = useState<Mode>('sign-in')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const get = (key: string) => String(form.get(key) ?? '')
    setBusy(true)
    setError(null)
    try {
      if (mode === 'sign-in') await signIn(get('email'), get('password'))
      else await signUp(get('name'), get('email'), get('password'))
    } catch (err) {
      setError(err instanceof AuthError ? err.message : 'Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  function switchMode(next: Mode) {
    setMode(next)
    setError(null)
  }

  return (
    <div className="grid min-h-dvh gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(25rem,0.85fr)_minmax(0,1.15fr)]">
      <main className="mx-auto flex w-full max-w-xl flex-col px-3 py-6 sm:px-9">
        <p className="text-2xl font-medium tracking-[-0.03em]">Lucide</p>

        <div className="my-auto flex flex-col gap-8 py-12">
          <h1 className="text-4xl leading-[1.05] font-medium tracking-[-0.04em] sm:text-5xl">
            <span className="block text-quiet">{mode === 'sign-in' ? 'Welcome back.' : 'Five minutes for your memory.'}</span>
            <span className="block">{mode === 'sign-in' ? 'Sign in to Lucide.' : 'Create your account.'}</span>
          </h1>

          <HeroPicture
            className="block overflow-hidden rounded-2xl lg:hidden"
            imageClassName="block aspect-[2/1] w-full object-cover object-[center_58%]"
          />

          <Button className="self-start" onClick={continueAsGuest}>Continue as guest</Button>

          <section className="flex flex-col gap-3" aria-label="Demo members">
            <Label>Try it with a demo member</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {DEMO_MEMBERS.map((m) => (
                <button
                  key={m.memberId}
                  type="button"
                  onClick={() => signInAsDemo(m.memberId)}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-pill p-3 text-left transition-colors hover:border-ink"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-page text-sm font-medium">
                    {initials(m.name)}
                  </span>
                  <span className="leading-tight">
                    <span className="block font-medium">{m.name}</span>
                    <span className="block text-sm font-light text-muted">
                      {m.sex === 'male' ? 'Man' : 'Woman'}, {m.ageBand.replace('-', ' to ')} · {m.device}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <div className="flex items-center gap-4">
            <span className="h-px flex-1 bg-line" />
            <Label>or with your email</Label>
            <span className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
            {mode === 'sign-up' && <Field label="Name" name="name" autoComplete="name" placeholder="Jane Doe" required />}
            <Field label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            <Field
              label="Password"
              name="password"
              type="password"
              autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
              placeholder={mode === 'sign-up' ? `At least ${MIN_PASSWORD} characters` : undefined}
              required
            />
            {error && (
              <p role="alert" className="text-sm text-lever-orange">
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-2">
              <Button type="submit" disabled={busy}>
                {mode === 'sign-in' ? 'Sign in' : 'Create account'}
              </Button>
              <Button variant="link" onClick={() => switchMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}>
                {mode === 'sign-in' ? 'New to Lucide? Create an account' : 'Already have an account? Sign in'}
              </Button>
            </div>
          </form>
        </div>

        <p className="text-xs font-light text-muted">
          Guest and demo profiles are kept in this browser.
        </p>
      </main>

      <HeroPicture
        className="relative hidden h-[min(calc(100dvh-2rem),64vw)] self-center overflow-hidden rounded-[24px] bg-page lg:block"
        imageClassName="absolute inset-0 size-full object-cover object-right"
      />
    </div>
  )
}
