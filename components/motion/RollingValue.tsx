'use client'

/**
 * Odometer-style digit roll for result values.
 * Adapted from guanmo-ai/ui-moments (MIT): "Odometer Stepper" / Like Burst count roll.
 *
 * - The DOM text is ALWAYS the final value (copy/select/screen readers never see an
 *   intermediate number); only digits that changed since the previous value get a
 *   short roll-in. No second layer, stagger or intermediate numbers.
 * - Digits are aligned from the right, so "$999" → "$1,000" rolls the digits that
 *   actually moved. Direction follows the numeric change (up = roll upwards).
 * - Show rapid edits directly until the user pauses. First render / SSR is static.
 * - prefers-reduced-motion: animations are disabled in CSS.
 */

import { useLayoutEffect, useRef, useState } from 'react'

function numericOf(text: string): number | null {
  const m = text.replace(/[\s\u00a0]/g, '').match(/-?\d[\d.,]*/)
  if (!m) return null
  // Only the ordering matters: strip separators, keep a rough magnitude.
  const n = parseFloat(m[0].replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

const MAX_ROLL_LENGTH = 32
const BURST_GAP_MS = 160

export function RollingValue({ text }: { text: string }) {
  // Derived-state pattern: remember the previous distinct value without effects,
  // so the roll is decided during the same render that shows the new value.
  const [pair, setPair] = useState<{ from: string | null; to: string }>({ from: null, to: text })
  let current = pair
  if (pair.to !== text) {
    current = { from: pair.to, to: text }
    setPair(current)
  }

  const from = current.from
  const root = useRef<HTMLSpanElement>(null)
  const lastChange = useRef(-Infinity)
  useLayoutEffect(() => {
    if (from === null) return
    const now = performance.now()
    root.current?.toggleAttribute('data-quiet', now - lastChange.current < BURST_GAP_MS)
    lastChange.current = now
  }, [from, text])

  if (from === null || from === text || text.length > MAX_ROLL_LENGTH || !/\d/.test(text)) {
    return <>{text}</>
  }

  const a = numericOf(from)
  const b = numericOf(text)
  const dir = a !== null && b !== null && b < a ? 'down' : 'up'

  const chars = Array.from(text)
  const oldChars = Array.from(from)
  return (
    <span ref={root} className="moment-roll" data-dir={dir}>
      {chars.map((ch, i) => {
        const fromRight = chars.length - 1 - i
        const old = oldChars[oldChars.length - 1 - fromRight]
        const changed = /\d/.test(ch) && old !== ch
        if (!changed) return <span key={`s${fromRight}`}>{ch}</span>
        return <span key={`r${fromRight}-${ch}`} className="moment-roll-digit">{ch}</span>
      })}
    </span>
  )
}
