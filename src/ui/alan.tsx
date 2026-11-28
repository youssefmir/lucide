export const ALAN_ACCOUNT = 'https://alan.com/app/dashboard'
export const ALAN_PLAY = 'https://alan.com/fr-fr/nouveautes'
export const ALAN_MAP = 'https://alan.com/fr-fr/assurance-sante/retraite'
export const ALAN_PHYSIO = 'https://alan.com/fr-fr/assurance-sante/remboursements-sante/a/remboursement-kine'
export const ALAN_MO = 'https://alan.com/fr-fr/trust-center/mo-faq'
export const ALAN_VISION = 'https://alan.com/fr-fr/privacy'
export const ALAN_SHOP = 'https://alan.com/fr-fr/cgv-lunettes'

export const ALAN_SERVICE_GUIDES: Partial<Record<string, string>> = {
  'Alan Map': ALAN_MAP,
  'Alan Shop': ALAN_SHOP,
  'Alan Play': ALAN_PLAY,
  'Alan Clinic': ALAN_MO,
  'Espace Mental': 'https://alan.com/fr-fr/assurance-sante/pourquoi-alan/app-sante',
  'the nutrition space': 'https://alan.com/fr-fr/assurance-sante/pourquoi-alan/app-sante',
}

export function AlanLinks({ guide, label, accountLabel = 'Open my Alan account' }: {
  guide: string
  label: string
  accountLabel?: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
      <a className="inline-flex min-h-10 items-center rounded-full bg-ink px-4 text-white focus-visible:outline-2 focus-visible:outline-offset-4" href={ALAN_ACCOUNT}>
        {accountLabel}
      </a>
      <a className="py-2 underline underline-offset-4" href={guide}>{label}</a>
    </div>
  )
}
