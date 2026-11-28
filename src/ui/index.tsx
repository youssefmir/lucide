// Small shared UI pieces. Screens may use them; they don't need to change them.
// The look: white page, Inter at weight 500 with tight tracking for titles, light body text,
// mono uppercase labels, hairline rules, pill-shaped controls, no shadows.

import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { SCREEN_IDS, type ScreenId } from '../navigation'
import type { LeverStatus } from '../levers'

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

/** A light grey panel with a hairline border. */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-[20px] border border-line bg-panel p-6', className)}>{children}</div>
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
        'inline-flex items-center gap-3 text-base transition-colors disabled:opacity-40',
        'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink',
        variant === 'primary' && cx('h-13 rounded-xl bg-ink pr-6 text-white hover:bg-ink/85', plain ? 'pl-6' : 'pl-1'),
        variant === 'secondary' && 'h-13 rounded-full border border-line bg-pill px-6 hover:border-ink',
        variant === 'link' && 'text-muted underline decoration-line underline-offset-4 hover:text-ink',
        className,
      )}
    >
      {variant === 'primary' && !plain && (
        <span className="grid size-11 place-items-center rounded-[10px] bg-white text-ink">
          <Arrow />
        </span>
      )}
      {children}
    </button>
  )
}

/** A numbered row: "01  Title / text", between hairlines. */
export function NumberedItem({ n, title, children }: { n: number; title: ReactNode; children?: ReactNode }) {
  return (
    <li className="grid grid-cols-[2.5rem_1fr] border-t border-line py-6 last:border-b">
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
  const heading = (
    <>
      {quiet && <span className="block text-quiet">{quiet}</span>}
      <span className="block">{title}</span>
    </>
  )

  if (index === 0) {
    return (
      <section
        id={id}
        className={cx(
          '-mx-3 overflow-hidden rounded-[24px] bg-page px-6 pt-32 sm:-mx-4 sm:px-14 sm:pt-56',
          HERO_IMAGE ? 'hero-photo pb-0 md:pb-20' : 'pb-14 sm:pb-20',
        )}
        // On a wide screen the photo fills the hero, as on rio.vignemale.com, and fades into the
        // grey page behind the text (see .hero-photo in index.css). On a phone it sits under the text.
        style={HERO_IMAGE ? ({ '--hero-image': `url(${HERO_IMAGE})` } as CSSProperties) : undefined}
      >
        <div className="flex max-w-3xl flex-col gap-8">
          <h1 className={cx(titleClass, 'text-5xl leading-[1.02] sm:text-[70px]')}>{heading}</h1>
          {lede && <p className={ledeClass}>{lede}</p>}
          {children}
          {footer && <footer className="flex flex-wrap items-center gap-3">{footer}</footer>}
        </div>
        {HERO_IMAGE && (
          <img
            src={HERO_IMAGE}
            alt=""
            className="-mx-6 mt-10 aspect-[4/3] w-[calc(100%+3rem)] max-w-none object-cover object-[75%_center] sm:-mx-14 sm:w-[calc(100%+7rem)] md:hidden"
          />
        )}
      </section>
    )
  }

  return (
    <section id={id} className="pt-16 pb-8 sm:pt-24">
      <div className="mb-12 flex items-center gap-4">
        <Label className="text-ink">{SECTION_LABELS[id]}</Label>
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="flex flex-col gap-10 px-0 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-end">
          {/* One screen per page now, so its title is the page's h1. */}
          <h1 className={cx(titleClass, 'text-4xl leading-[1.08] sm:text-[54px]')}>{heading}</h1>
          {lede && <p className={cx(ledeClass, 'text-base lg:pb-2')}>{lede}</p>}
        </div>
        {children && <div className="flex flex-col gap-4">{children}</div>}
        {footer && <footer className="flex flex-wrap items-center gap-3">{footer}</footer>}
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
