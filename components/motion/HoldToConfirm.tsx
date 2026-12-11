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
 * - Hints/results are announced through an aria-live region; the fill is driven by
 *   requestAnimationFrame (works the same with reduced motion, which only drops the
 *   decorative tremble/scale). Styles live in app/moments.css.
 */

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'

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
  const fillRef = useRef<HTMLSpanElement>(null)
  const [holding, setHolding] = useState(false)
  const [done, setDone] = useState(false)
  const [hint, setHint] = useState('')
  const [announce, setAnnounce] = useState('')

  const frame = useRef(0)
  const startedAt = useRef(0)
  const level = useRef(0)
  const holdingRef = useRef(false)
  const keyHeld = useRef(false)
  const suppressClick = useRef(false)
  const armed = useRef(false)
  const timers = useRef<{ hint?: ReturnType<typeof setTimeout>; done?: ReturnType<typeof setTimeout>; arm?: ReturnType<typeof setTimeout> }>({})

  const paint = (v: number) => {
    level.current = v
    if (fillRef.current) fillRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`
  }

  const say = useCallback((text: string, live = true) => {
    clearTimeout(timers.current.hint)
    setHint(text)
    if (live) setAnnounce(text)
    if (text) timers.current.hint = setTimeout(() => setHint(''), 1600)
  }, [])

  const finish = useCallback(() => {
    holdingRef.current = false
    cancelAnimationFrame(frame.current)
    paint(1)
    setHolding(false)
    setDone(true)
    armed.current = false
    onConfirm()
    say(doneText)
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate?.(12) } catch { /* unsupported */ }
    }
    clearTimeout(timers.current.done)
    timers.current.done = setTimeout(() => {
      setDone(false)
      paint(0)
    }, 1400)
  }, [onConfirm, say, doneText])

  const start = useCallback(() => {
    if (disabled || done || holdingRef.current) return
    holdingRef.current = true
    setHolding(true)
    const from = level.current
    startedAt.current = performance.now() - from * HOLD_MS
    const tick = (now: number) => {
      if (!holdingRef.current) return
      const k = Math.min(1, (now - startedAt.current) / HOLD_MS)
      // ease-in-out so the sweep feels like it is building up
      paint(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)
      if (k >= 1) finish()
      else frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }, [disabled, done, finish])

  const release = useCallback(() => {
    if (!holdingRef.current) return
    holdingRef.current = false
    cancelAnimationFrame(frame.current)
    setHolding(false)
    setTimeout(() => {
      suppressClick.current = false
    }, 0)
    if (performance.now() - startedAt.current < 240) say(keepHoldingText)
    // drain the fill back to zero
    const from = level.current
    const t0 = performance.now()
    const drain = (now: number) => {
      if (holdingRef.current) return
      const k = Math.min(1, (now - t0) / 260)
      paint(from * (1 - k))
      if (k < 1) frame.current = requestAnimationFrame(drain)
    }
    frame.current = requestAnimationFrame(drain)
  }, [say, keepHoldingText])

  useEffect(() => {
    const onBlur = () => release()
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onBlur)
    const tm = timers.current
    return () => {
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onBlur)
      cancelAnimationFrame(frame.current)
      clearTimeout(tm.hint)
      clearTimeout(tm.done)
      clearTimeout(tm.arm)
    }
  }, [release])

  return (
    <>
    <button
      type="button"
      disabled={disabled}
      aria-describedby={hintId}
      title={holdHint}
      data-holding={holding ? '' : undefined}
      data-done={done ? '' : undefined}
      className={`moment-hold ${className}`}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        suppressClick.current = true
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
        keyHeld.current = true
        if (!e.repeat) start()
      }}
      onKeyUp={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        keyHeld.current = false
        release()
      }}
      onBlur={release}
      onClick={(e) => {
        // Pointer and held-key activations are handled by the hold itself.
        if (suppressClick.current || e.detail !== 0) {
          suppressClick.current = false
          return
        }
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
        <span ref={fillRef} className="moment-hold-fill" />
      </span>
      <span className="moment-hold-label">{children}</span>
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
