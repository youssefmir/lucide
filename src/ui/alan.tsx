// The Alan pages behind Lucide's buttons. Each one was opened on 28 November 2026 and has its own
// content: alan.com answers unknown paths with a catch-all page, so guessed short links such as
// /mo or /precision are left out. docs/ALAN.md says what each service does.
//
// alan.com/map and alan.com/app/dashboard are app links (alan.com's apple-app-site-association):
// on a phone with the Alan app they open the app itself, on Alan Map or the member's home. On a
// computer, /map leads to the page of the Alan app and /app/dashboard to the member space.
// Every link opens in a new tab, so the check-up stays open behind it.

/** The member's home in the Alan app (app link). */
export const ALAN_ACCOUNT = 'https://alan.com/app/dashboard'
/** Alan Map (app link). */
export const ALAN_MAP = 'https://alan.com/map'
/** The Alan Play page. */
export const ALAN_PLAY = 'https://alan.com/play'
/** Alan Clinic, by Alan's own short link. */
export const ALAN_CLINIC = 'https://alan.com/clinique'
/** Alan's glasses at Alan Shop, by Alan's own short link. */
export const ALAN_SHOP = 'https://alan.com/eyewear'
/** The page of the Alan app: Alan Shop, Alan Map and the themed spaces (Mental, nutrition…). */
export const ALAN_APP = 'https://alan.com/fr-fr/assurance-sante/pourquoi-alan/app-sante'
/** Partner opticians: 15 % off class B frames, up to 20 % off lenses. */
export const ALAN_OPTICIANS = 'https://alan.com/fr-fr/assurance-sante/pourquoi-alan/opticien-partenaire'
/** Alan's guide to the cover of glasses and lenses. */
export const ALAN_GLASSES_COVER =
  'https://alan.com/fr-fr/assurance-sante/remboursements-sante/a/remboursement-lunettes-lentilles'
/** Alan's guide to the cover of hearing aids. */
export const ALAN_HEARING_AIDS =
  'https://alan.com/fr-fr/assurance-sante/mutuelle-entreprise/a/appareil-auditif-quel-remboursement-en-2026'
/** Alan's own visual acuity test, launched in 2022. */
export const ALAN_VISION = 'https://alan.com/fr-fr/blog/etre-partenaire-sante/a/le-test-dacuite-visuelle-alan-quesaco'
/** Alan's guide to physiotherapy and its cover. */
export const ALAN_PHYSIO = 'https://alan.com/fr-fr/assurance-sante/remboursements-sante/a/remboursement-kine'
/** Mo, Alan's AI assistant. */
export const ALAN_MO = 'https://alan.com/fr-fr/trust-center/mo-faq'
/** Alan Precision, announced for Alan's 10th anniversary. */
export const ALAN_PRECISION = 'https://alan.com/fr-fr/l/alan10-annonces'

/** The page behind the button of each care pathway (server/pathways.ts), by service name. */
export const ALAN_SERVICE_GUIDES: Partial<Record<string, string>> = {
  'Alan Map': ALAN_MAP,
  'Alan Shop': ALAN_SHOP,
  'Alan Play': ALAN_PLAY,
  'Alan Clinic': ALAN_CLINIC,
  'Espace Mental': ALAN_APP,
  'the nutrition space': ALAN_APP,
}

/** Opens a link in a new tab. */
export const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' } as const

export function AlanLinks({ guide, label, accountLabel = 'Open my Alan account' }: {
  guide: string
  label: string
  accountLabel?: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
      <a
        {...NEW_TAB}
        className="inline-flex min-h-10 items-center rounded-full bg-ink px-4 text-white transition-colors hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-4"
        href={ALAN_ACCOUNT}
      >
        {accountLabel}
      </a>
      <a {...NEW_TAB} className="py-2 underline underline-offset-4 hover:text-ink" href={guide}>{label}</a>
    </div>
  )
}
