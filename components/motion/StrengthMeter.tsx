'use client'

/**
 * Segmented strength meter (password strength etc.).
 * Adapted from guanmo-ai/ui-moments (MIT): "Strength Meter" — each segment fills
 * left-to-right with a short stagger and the tone recolours as the score changes.
 * Purely decorative (aria-hidden): callers keep the textual label next to it.
 * transform-only (scaleX), no layout shift; instant under reduced motion.
 */

export function StrengthMeter({
  score,
  segments = 4,
  toneClass,
  trackClass = 'bg-slate-200 dark:bg-slate-700',
  className = 'h-2',
}: {
  /** filled segment count (0..segments) */
  score: number
  segments?: number
  /** Tailwind background class for filled segments, e.g. 'bg-green-500' */
  toneClass: string
  trackClass?: string
  /** container sizing (height, flex) */
  className?: string
}) {
  return (
    <div className={`flex gap-1 ${className}`} aria-hidden="true">
      {Array.from({ length: segments }, (_, i) => (
        <div
          key={i}
          className={`moment-meter-seg ${trackClass}`}
          data-on={score > i ? '' : undefined}
          style={{ ['--n' as string]: i }}
        >
          <span className={toneClass} />
        </div>
      ))}
    </div>
  )
}
