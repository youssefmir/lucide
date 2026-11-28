// Shows each [data-reveal] element when it scrolls into view, once (see the motion rules in index.css).
// One observer for the whole app: a MutationObserver picks up the elements of each new page.
// Safety net: an element already on screen is shown after 1.2 s even if the observer stays silent
// (background tabs and hidden previews pause it), so no text is ever left invisible.

import { useEffect } from 'react'

const PENDING = '[data-reveal]:not([data-shown])'
const SAFETY_MS = 1200

function onScreen(el: Element): boolean {
  const r = el.getBoundingClientRect()
  return r.bottom > 0 && r.top < window.innerHeight
}

export function useReveal() {
  useEffect(() => {
    const show = (el: Element) => el.setAttribute('data-shown', '')
    let reduced = false
    try {
      reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch {
      // Old browsers: animate.
    }

    const observer =
      !reduced && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (!entry.isIntersecting) continue
                show(entry.target)
                observer?.unobserve(entry.target)
              }
            },
            { rootMargin: '0px 0px -6% 0px' },
          )
        : null

    let safety = 0
    const sweep = () =>
      document.querySelectorAll(PENDING).forEach((el) => {
        if (!onScreen(el)) return
        show(el)
        observer?.unobserve(el)
      })

    const scan = () => {
      document.querySelectorAll(PENDING).forEach((el) => (observer ? observer.observe(el) : show(el)))
      window.clearTimeout(safety)
      safety = window.setTimeout(sweep, SAFETY_MS)
    }

    // MutationObserver already batches the changes of a render; observe() ignores elements it knows.
    const mutations = new MutationObserver(scan)
    scan()
    mutations.observe(document.body, { childList: true, subtree: true })
    const onVisible = () => document.visibilityState === 'visible' && sweep()
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      window.clearTimeout(safety)
      mutations.disconnect()
      observer?.disconnect()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
}
