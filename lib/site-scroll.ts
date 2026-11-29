'use client'

/** Return the element that actually scrolls while the consent row is visible. */
export function getSiteScrollport(): HTMLElement | null {
  if (typeof document === 'undefined') return null
  const pane = document.getElementById('site-scrollport')
  if (!pane) return null
  return /^(auto|scroll)$/.test(getComputedStyle(pane).overflowY) ? pane : null
}

export function getHeaderScrollOffset(): number {
  if (typeof document === 'undefined') return 80
  const header = document.querySelector<HTMLElement>('header[data-embed-hide]')
  return (header?.getBoundingClientRect().height ?? 64) + 16
}

/** Scroll a section into view without hiding its heading below the sticky header. */
export function scrollToSiteElement(
  target: HTMLElement,
  behavior: ScrollBehavior = 'smooth',
) {
  const offset = getHeaderScrollOffset()
  const pane = getSiteScrollport()
  if (pane) {
    const paneRect = pane.getBoundingClientRect()
    const top = pane.scrollTop + target.getBoundingClientRect().top - paneRect.top - offset
    pane.scrollTo({ top: Math.max(0, top), behavior })
    return
  }
  const top = window.scrollY + target.getBoundingClientRect().top - offset
  window.scrollTo({ top: Math.max(0, top), behavior })
}

export function resetSiteScroll() {
  getSiteScrollport()?.scrollTo({ top: 0, behavior: 'auto' })
  window.scrollTo({ top: 0, behavior: 'auto' })
}

/** Lock both scrolling modes and restore the exact inline styles afterwards. */
export function lockSiteScroll() {
  const previousBodyOverflow = document.body.style.overflow
  const pane = getSiteScrollport()
  const previousPaneOverflow = pane?.style.overflowY ?? ''
  document.body.style.overflow = 'hidden'
  if (pane) pane.style.overflowY = 'hidden'

  return () => {
    document.body.style.overflow = previousBodyOverflow
    if (pane) pane.style.overflowY = previousPaneOverflow
  }
}
