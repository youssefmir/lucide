// Small shared UI pieces. Screens may use them; they don't need to change them.
// The look: white page, Inter at weight 500 with tight tracking for titles, light body text,
// mono uppercase labels, hairline rules, pill-shaped controls, no shadows.

import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { SCREEN_IDS, useNavigation, type ScreenId } from '../navigation'
import type { LeverStatus } from '../levers'

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

/**
 * Props that make an element arrive out of a blur when it scrolls into view (see index.css).
 * `ms` delays it, to stagger the lines of a title or the rows of a list.
 */
export function reveal(ms = 0): { 'data-reveal': ''; style: CSSProperties } {
  return { 'data-reveal': '', style: { '--reveal-delay': `${ms}ms` } as CSSProperties }
}

/** A light grey panel with a hairline border. */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div {...reveal()} className={cx('rounded-[20px] border border-line bg-panel p-6', className)}>
      {children}
    </div>
  )
}

/** A small mono uppercase label: "01 / HEARING". */
export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('font-mono text-xs tracking-wide text-quiet uppercase', className)}>{children}</span>
}

/** A mono chip with a hairline border. */
export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-line bg-pill px-3 py-1.5 font-mono text-[11px] tracking-wide uppercase">
      {children}
    </span>
  )
}

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
      <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'link'
  /** Hide the arrow square of the primary button. */
  plain?: boolean
}

/** Primary: black, with a white square holding an arrow. Secondary: a white pill with a hairline. */
export function Button({ variant = 'primary', plain, className, children, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        'group inline-flex items-center gap-3 text-base transition-colors disabled:opacity-40',
        'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink',
        variant === 'primary' && cx('h-13 rounded-xl bg-ink pr-6 text-white hover:bg-ink/85', plain ? 'pl-6' : 'pl-1'),
        variant === 'secondary' && 'h-13 rounded-full border border-line bg-pill px-6 hover:border-ink',
        variant === 'link' && 'text-muted underline decoration-line underline-offset-4 hover:text-ink',
        className,
      )}
    >
      {variant === 'primary' && !plain && (
        <span className="grid size-11 place-items-center rounded-[10px] bg-white text-ink">
          <span className="transition-transform duration-300 ease-out group-hover:translate-x-0.5">
            <Arrow />
          </span>
        </span>
      )}
      {children}
    </button>
  )
}

/** A numbered row: "01  Title / text", between hairlines. */
export function NumberedItem({ n, title, children }: { n: number; title: ReactNode; children?: ReactNode }) {
  return (
    <li {...reveal((n - 1) * 90)} className="grid grid-cols-[2.5rem_1fr] border-t border-line py-6 last:border-b">
      <Label className="pt-1.5">{String(n).padStart(2, '0')}</Label>
      <div>
        <p className="text-xl font-medium tracking-[-0.02em]">{title}</p>
        {children && <div className="mt-1.5 text-[15px] leading-relaxed font-light text-muted">{children}</div>}
      </div>
    </li>
  )
}

/**
 * The photo of the hero. Put the file in public/images/ and set its path here, e.g. '/images/hero.jpg'.
 * It should show what Lucide is for: people in their fifties or sixties, outdoors, together.
 * Pick a photo whose subject is on the right half: the left half fades behind the text.
 */
export const HERO_IMAGE: string | null = '/images/hero.webp'

const titleClass = 'font-medium tracking-[-0.04em] text-balance'
const ledeClass = 'max-w-xl text-lg leading-relaxed font-light tracking-[0.02em] text-muted'

/**
 * A section of the single page. Its id is the screen id, so the navigation can scroll to it.
 * The title has an optional quiet grey line, then a black one.
 * The welcome section is the hero: a grey panel with a bigger title.
 */
export function Screen({
  id,
  quiet,
  title,
  lede,
  children,
  footer,
}: {
  id: ScreenId
  /** The grey first line of the title. */
  quiet?: ReactNode
  title: ReactNode
  lede?: ReactNode
  children?: ReactNode
  footer?: ReactNode
}) {
  const index = SCREEN_IDS.indexOf(id)
  const { openTests } = useNavigation()
  // The hero waits a little longer, so the page has time to settle on first load.
  const start = index === 0 ? 120 : 60
  const heading = (
    <>
      {quiet && (
        <span {...reveal(start)} className="block text-quiet">
          {quiet}
        </span>
      )}
      <span {...reveal(start + 120)} className="block">
        {title}
      </span>
    </>
  )

  if (index === 0) {
    return (
      <section
        id={id}
        className={cx(
          'relative -mx-3 overflow-hidden rounded-[24px] bg-page px-6 pt-32 sm:-mx-4 sm:px-14 sm:pt-56 md:pt-36',
          HERO_IMAGE ? 'pb-0 md:min-h-[780px] md:pb-20' : 'pb-14 sm:pb-20',
        )}
      >
        <div className="relative z-10 flex max-w-3xl flex-col gap-8 md:max-w-[min(48rem,58%)]">
          <h1 className={cx(titleClass, 'text-5xl leading-[1.02] sm:text-[70px]')}>{heading}</h1>
          {lede && (
            <p {...reveal(start + 260)} className={ledeClass}>
              {lede}
            </p>
          )}
          {children}
          {footer && (
            <footer {...reveal(start + 380)} className="flex flex-wrap items-center gap-3">
              {footer}
            </footer>
          )}
        </div>
        {HERO_IMAGE && (
          <>
            {/* A light veil on the left of a wide hero, so the lede stays readable where the hill rises. */}
            <div className="hero-veil pointer-events-none absolute inset-0 z-[1] hidden md:block" />
            {/*
              The photo is the background of the hero, as on rio.vignemale.com: on a wide screen it covers
              the whole panel and the text sits on its sky. On a phone the sky can't hold all the text, so
              the photo comes under it, bleeding to the edges and fading into the grey (.hero-bg, index.css).
            */}
            <img
              src={HERO_IMAGE}
              alt=""
              className="hero-bg pointer-events-none relative -mx-6 mt-4 block h-80 w-[calc(100%+3rem)] max-w-none object-cover object-[80%_90%] select-none sm:-mx-14 sm:h-96 sm:w-[calc(100%+7rem)] md:absolute md:inset-0 md:z-0 md:m-0 md:h-full md:w-full md:object-[50%_100%]"
            />
          </>
        )}
      </section>
    )
  }

  // A test page looks like an app, not like the landing page: a white sheet on the grey page, a
  // compact title, and the actions in a bar fixed to the bottom of the screen.
  return (
    <section id={id} className="mx-auto w-full max-w-5xl pt-6 pb-36 sm:pt-10">
      <div className="rounded-[28px] border border-line bg-white p-5 sm:p-10">
        <Label className="text-ink">{SECTION_LABELS[id]}</Label>
        {/* One screen per page, so its title is the page's h1. */}
        <h1 className={cx(titleClass, 'mt-4 text-[32px] leading-[1.08] sm:text-[44px]')}>{heading}</h1>
        {lede && (
          <p {...reveal(start + 260)} className={cx(ledeClass, 'mt-4 max-w-2xl text-base')}>
            {lede}
          </p>
        )}
        {/* Cards and numbered rows inside arrive on their own (see Card, NumberedItem). */}
        {children && <div className="mt-8 flex flex-col gap-4">{children}</div>}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Button variant="link" onClick={openTests}>
            ← All tests
          </Button>
          {footer && <div className="flex flex-wrap items-center gap-3">{footer}</div>}
        </div>
      </div>
    </section>
  )
}

const SECTION_LABELS: Record<ScreenId, string> = {
  welcome: '',
  watch: '01 / Your watch',
  'hearing-test': '02 / Your hearing',
  'hearing-simulator': '03 / Hear your future',
  vision: '04 / Your vision',
  questionnaire: '05 / The rest',
  result: '06 / Your result',
}

/** The status dot of a lever. */
export function StatusDot({ status }: { status: LeverStatus }) {
  const color = { green: 'bg-lever-green', orange: 'bg-lever-orange', unknown: 'bg-lever-unknown' }[status]
  return <span aria-label={status} className={cx('inline-block size-2.5 shrink-0 rounded-full', color)} />
}
