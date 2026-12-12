'use client'

/**
 * Hold-to-confirm button for destructive one-shot actions (e.g. clear history).
 * Adapted from guanmo-ai/ui-moments (MIT): "Hold to Confirm".
 *
 * - Pointer: press and hold ~0.9s; a fill sweeps across, the label trembles near the
 *   end, then onConfirm fires and the button flashes a ✓. Releasing early drains the
 *   fill; a quick tap shows a "keep holding" hint.
 * - Keyboard: hold Enter or Space (same timing, keyup cancels).
 * - Assistive tech / virtual clicks (click with detail === 0 that did not come from a
 *   held key): two-step confirm — first activation announces "press again", a second
 *   within 4s confirms. So nobody is locked out of the action.
 * - Hints/results use a live region. The hold timer also works with motion
 *   disabled. CSS handles the decorative sweep independently of confirmation.
 */

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'

const HOLD_MS = 900

export function HoldToConfirm({
  onConfirm,
  disabled,
  className = '',
  children,
  holdHint,
  keepHoldingText,
  pressAgainText,
  doneText,
}: {
  onConfirm: () => void
  disabled?: boolean
  className?: string
  children: ReactNode
  /** Persistent description (aria-describedby + title), e.g. "Press and hold to clear" */
  holdHint: string
  keepHoldingText: string
  pressAgainText: string
  doneText: string
}) {
  const hintId = useId()
  const [holding, setHolding] = useState(false)
  const [done, setDone] = useState(false)
  const [hint, setHint] = useState('')
  const [announce, setAnnounce] = useState('')

  const startedAt = useRef(0)
  const suppressClick = useRef(false)
  const armed = useRef(false)
  const timers = useRef<{
    hold?: ReturnType<typeof setTimeout>
    hint?: ReturnType<typeof setTimeout>
    done?: ReturnType<typeof setTimeout>
    arm?: ReturnType<typeof setTimeout>
  }>({})

  const say = useCallback((text: string) => {
    clearTimeout(timers.current.hint)
    setHint(text)
    setAnnounce(text)
    if (text) timers.current.hint = setTimeout(() => setHint(''), 1600)
  }, [])

  const finish = useCallback(() => {
    clearTimeout(timers.current.hold)
    timers.current.hold = undefined
    clearTimeout(timers.current.arm)
    setHolding(false)
    setDone(true)
    armed.current = false
    onConfirm()
    say(doneText)
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate?.(12) } catch { /* unsupported */ }
    }
    clearTimeout(timers.current.done)
    timers.current.done = setTimeout(() => setDone(false), 1400)
  }, [onConfirm, say, doneText])

  const start = useCallback(() => {
    if (disabled || done || timers.current.hold !== undefined) return
    armed.current = false
    clearTimeout(timers.current.arm)
    startedAt.current = performance.now()
    setHolding(true)
    timers.current.hold = setTimeout(finish, HOLD_MS)
  }, [disabled, done, finish])

  const release = useCallback(() => {
    if (timers.current.hold === undefined) return
    clearTimeout(timers.current.hold)
    timers.current.hold = undefined
    setHolding(false)
    if (performance.now() - startedAt.current < 240) say(keepHoldingText)
  }, [say, keepHoldingText])

  useEffect(() => {
    if (disabled) release()
    const onBlur = () => {
      suppressClick.current = false
      release()
    }
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onBlur)
    return () => {
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onBlur)
    }
  }, [disabled, release])

  useEffect(() => {
    const tm = timers.current
    return () => {
      clearTimeout(tm.hold)
      clearTimeout(tm.hint)
      clearTimeout(tm.done)
      clearTimeout(tm.arm)
    }
  }, [])

  return (
    <>
    <button
      type="button"
      disabled={disabled && !done}
      aria-disabled={done || undefined}
      style={{ '--moment-hold-time': `${HOLD_MS}ms` } as CSSProperties}
      aria-describedby={hintId}
      title={holdHint}
      data-holding={holding ? '' : undefined}
      data-done={done ? '' : undefined}
      className={`moment-hold ${className}`}
      onPointerDown={(e) => {
        if (disabled || done || e.button !== 0) return
        try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* noop */ }
        start()
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        suppressClick.current = true
        if (!e.repeat) start()
      }}
      onKeyUp={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        suppressClick.current = false
        release()
      }}
      onBlur={() => {
        suppressClick.current = false
        release()
      }}
      onClick={(e) => {
        // Pointer and held-key activations are handled by the hold itself.
        if (disabled || done || suppressClick.current || e.detail !== 0) return
        // Virtual click (screen reader / switch access): two-step confirm.
        if (armed.current) {
          clearTimeout(timers.current.arm)
          finish()
          return
        }
        armed.current = true
        say(pressAgainText)
        clearTimeout(timers.current.arm)
        timers.current.arm = setTimeout(() => {
          armed.current = false
        }, 4000)
      }}
    >
      <span className="moment-hold-track" aria-hidden="true">
        <span className="moment-hold-fill" />
      </span>
      <span className="moment-hold-label">{children}</span>
      <svg className="moment-hold-check" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="m4 10 4 4 8-8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="moment-hold-hint" data-show={hint ? '' : undefined} aria-hidden="true">
        {hint}
      </span>
    </button>
    {/* Outside the button so they never become part of its accessible name. */}
    <span id={hintId} className="sr-only">
      {holdHint}
    </span>
    <span className="sr-only" role="status" aria-live="polite">
      {announce}
    </span>
    </>
  )
}
