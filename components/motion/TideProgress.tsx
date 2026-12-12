// Adapted from guanmo-ai/ui-moments (MIT) — Tide Progress.

/**
 * Indeterminate activity in an existing icon slot. The enclosing status
 * announces the localized action. The two waves never imply a percentage.
 */
export function TideProgress() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" className="moment-tide" fill="currentColor" aria-hidden="true">
      <path opacity=".42" d="M0 8q4-4 8 0t8 0 8 0 8 0v8H0Z" />
      <path d="M0 9q4 4 8 0t8 0 8 0 8 0v7H0Z" />
    </svg>
  )
}
