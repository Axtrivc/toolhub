/**
 * Adapted from guanmo-ai/ui-moments (MIT).
 * Browser APIs are only used in event handlers and effects.
 */

/** True when it is safe and welcome to run a decorative Web Animation. */
export function canAnimate(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  return typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function'
}

/** The production CSS minifier may rewrite 220ms as .22s. WAAPI always takes ms. */
export function momentTiming(duration: 'control' | 'accent' | 'ring', curve: 'ease' | 'slide' = 'ease') {
  const style = getComputedStyle(document.documentElement)
  const time = style.getPropertyValue(`--moment-${duration}`).trim()
  return {
    duration: Math.round(parseFloat(time) * (time.endsWith('ms') ? 1 : 1000)) || 0,
    easing: style.getPropertyValue(`--moment-${curve}`).trim() || 'ease-out',
  }
}

/** Run el.animate only when motion is allowed; returns the Animation or null. */
export function animateIfAllowed(
  el: Element | null | undefined,
  keyframes: Keyframe[] | PropertyIndexedKeyframes,
  options: number | KeyframeAnimationOptions,
): Animation | null {
  if (!el || !canAnimate()) return null
  try {
    return el.animate(keyframes, options)
  } catch {
    return null
  }
}

/** i18n "done" labels carry a leading ✓; the animated check icon replaces it visually. */
export function stripCheck(label: string): string {
  return label.replace(/^\s*✓\s*/, '')
}
