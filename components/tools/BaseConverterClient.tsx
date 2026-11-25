'use client'

import { useMemo, useState } from 'react'
import { CalculatorField, CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { selVars } from './batch13Tools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { BaseConverterL10n } from '@/lib/i18n/tools-l10n/base-converter'

const tui = makeRegistryTui({ 'base-converter': BaseConverterL10n })

// ── Base Converter(任意进制含小数)──
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'.split('')

function parseInBase(s: string, base: number): number | null {
  const v = s.trim().toLowerCase()
  if (!v) return null
  const neg = v.startsWith('-')
  const body = neg ? v.slice(1) : v
  const [intPart, fracPart] = body.split('.')
  if (!intPart && !fracPart) return null
  let total = 0
  for (const ch of intPart) {
    const d = DIGITS.indexOf(ch)
    if (d < 0 || d >= base) return null
    total = total * base + d
  }
  let frac = 0
  let scale = 1 / base
  if (fracPart) {
    for (const ch of fracPart) {
      const d = DIGITS.indexOf(ch)
      if (d < 0 || d >= base) return null
      frac += d * scale
      scale /= base
    }
  }
  return (neg ? -1 : 1) * (total + frac)
}

function formatInBase(value: number, base: number, fracDigits = 10): string {
  if (!Number.isFinite(value)) return '—'
  const neg = value < 0
  const abs = Math.abs(value)
  let int = Math.floor(abs)
  let frac = abs - int
  let intStr = ''
  do {
    intStr = DIGITS[int % base] + intStr
    int = Math.floor(int / base)
  } while (int > 0)
  if (frac > 0) {
    let fracStr = ''
    let f = frac
    for (let i = 0; i < fracDigits && f > 1e-12; i++) {
      f *= base
      const d = Math.floor(f)
      fracStr += DIGITS[Math.min(d, base - 1)]
      f -= d
    }
    fracStr = fracStr.replace(/0+$/, '')
    return `${neg ? '-' : ''}${intStr}${fracStr ? '.' : ''}${fracStr}`
  }
  return `${neg ? '-' : ''}${intStr}`
}

export function BaseConverterClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('base-converter', locale, key, fb)
  const [value, setValue] = useState('255')
  const [base, setBase] = useState(10)

  const parsed = useMemo(() => parseInBase(value, base), [value, base])
  const bases: Array<[number, string]> = [
    [2, L('binary', 'Binary (2)')],
    [8, L('octal', 'Octal (8)')],
    [10, L('decimal', 'Decimal (10)')],
    [16, L('hexadecimal', 'Hexadecimal (16)')],
    [32, L('base32', 'Base32')],
    [36, L('base36', 'Base36')],
  ]

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorField id="bc-val" type="text" label={L('valueLabel', 'Value')} value={value} onChange={setValue} placeholder="255.5" />
        <div>
          <label htmlFor="bc-base" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inBase', 'Input base')}</label>
          <select id="bc-base" value={base} onChange={(e) => setBase(Number(e.target.value))}
            className="w-full rounded-lg border p-3 shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200" style={selVars}>
            {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36].map((b) => (
              <option key={b} value={b}>Base {b}{[2, 8, 10, 16].includes(b) ? ` (${L('common', 'common')})` : ''}</option>
            ))}
          </select>
        </div>
      </div>

      {parsed === null && value.trim() && (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">
          ⚠️ “{value}” {L('invalidDigit', 'is not a valid number in base')} {base}
        </p>
      )}

      <div role="status" aria-live="polite" className="space-y-3">
        {bases.map(([b, label]) => (
          <div key={b} className="flex flex-wrap items-center gap-2 rounded-lg border p-3 sm:gap-3" style={{ borderColor: 'rgb(var(--border))' }}>
            <span className="w-32 shrink-0 text-sm sm:w-40" style={{ color: 'rgb(var(--text-muted))' }}>{label}</span>
            {/* flex-auto(而非 flex-1):折行判定按数值真实宽度算——es/de 的
                Copiar/Kopieren 按钮更宽,把 flex-1 数值列挤到 60px 会让
                "11111111" 这类短结果从中间断行;空间不足时按钮整颗换到
                第二行,数值保持完整一行。 */}
            <code className="min-w-0 flex-auto break-all font-mono text-sm" style={{ color: 'rgb(var(--text))' }}>
              {parsed === null ? '—' : formatInBase(parsed, b)}
            </code>
            {parsed !== null && <CopyButton value={formatInBase(parsed, b)} />}
          </div>
        ))}
      </div>
      <CalculatorNote>{L('note', '🔢 Digits above 9 are letters a-z (so base 36 uses 0-9 then a-z). Fractional conversions truncate at ~10 digits; binary fractions like 0.1 decimal repeat forever by nature.')}</CalculatorNote>
    </div>
  )
}
