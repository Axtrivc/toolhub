'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { resetSiteScroll, scrollToSiteElement } from '@/lib/site-scroll'

/** Keep route changes positioned correctly in both window and consent scrollport modes. */
export function RouteScrollManager() {
  const pathname = usePathname()
  const previousPath = useRef(pathname)
  const isPopNavigation = useRef(false)

  useEffect(() => {
    let resetFlagTimer: number | undefined
    const onPopState = () => {
      isPopNavigation.current = true
      window.clearTimeout(resetFlagTimer)
      // Hash-only history entries do not run the pathname effect; do not leak this
      // flag into the next unrelated Link navigation.
      resetFlagTimer = window.setTimeout(() => {
        isPopNavigation.current = false
      }, 200)
    }
    window.addEventListener('popstate', onPopState)
    return () => {
      window.clearTimeout(resetFlagTimer)
      window.removeEventListener('popstate', onPopState)
    }
  }, [])

  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    const preserveRestoration = isPopNavigation.current
    isPopNavigation.current = false

    const frame = window.requestAnimationFrame(() => {
      const hash = window.location.hash.slice(1)
      if (hash) {
        let id = hash
        try {
          id = decodeURIComponent(hash)
        } catch {
          // A malformed user-provided escape is treated as a literal id.
        }
        const target = document.getElementById(id)
        if (target) {
          scrollToSiteElement(target, 'auto')
          return
        }
      }
      // Browser history navigation owns its saved position; new navigation starts at the top.
      if (!preserveRestoration) resetSiteScroll()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [pathname])

  return null
}
