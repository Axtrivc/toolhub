/**
 * Shared helpers for the micro-interactions adapted from guanmo-ai/ui-moments (MIT).
 * SSR-safe: every helper checks for `window` before touching browser APIs.
 */

/** True when it is safe and welcome to run a decorative Web Animation. */
export function canAnimate(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  return typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function'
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
