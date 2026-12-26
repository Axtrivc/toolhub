'use client'

import { makeTextTool } from './makeTextTool'
import { CreditCardValidatorL10n } from '@/lib/i18n/tools-l10n/credit-card-validator'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CalculatorNote, ResultCard } from '@/components/calculator/CalculatorField'
import { ResultActions } from '@/components/ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { t } from '@/lib/i18n'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'

interface CardAnalysis {
  ok: boolean
  formatted: string
  brandText: string
  summary: string
  checks: { label: string; ok: boolean; detail: string }[]
}

function analyzeCardNumber(input: string): CardAnalysis | null {
  const cleaned = input.replace(/[\s-]/g, '')
  if (!input.trim()) return null
  if (!/^\d{12,19}$/.test(cleaned)) {
    const digitCount = cleaned.replace(/\D/g, '').length
    const msg = `Not card-number-shaped: after stripping spaces and dashes it must be 12-19 digits (got ${digitCount} digit${digitCount === 1 ? '' : 's'}${cleaned.length > 32 ? ', input too long' : ''}).`
    return {
      ok: false,
      formatted: groupCard(cleaned.replace(/\D/g, '').slice(0, 19)) || '—',
      brandText: '—',
      summary: msg,
      checks: [{ label: 'Number format (12-19 digits)', ok: false, detail: msg }],
    }
  }
  const brand = CARD_BRANDS.find((b) => b.test(cleaned))
  const luhnOk = luhnCheck(cleaned)
  const lengthOk = Boolean(brand && brand.lengths.includes(cleaned.length))
  const brandText = brand
    ? brand.name
    : 'Unrecognized IIN range (only Visa/MC/Amex/Discover/JCB/Diners/UnionPay prefixes are cataloged)'
  const ok = Boolean(brand && lengthOk && luhnOk)
  const checks = [
    {
      label: 'Number format',
      ok: true,
      detail: `${cleaned.length} digits, digits only after removing spaces/dashes`,
    },
    {
      label: 'Luhn checksum',
      ok: luhnOk,
      detail: luhnOk ? 'Checksum passes (sum is a multiple of 10)' : 'Checksum fails (sum is not a multiple of 10)',
    },
    {
      label: 'Brand prefix & length',
      ok: Boolean(brand && lengthOk),
      detail: !brand
        ? 'Prefix not in cataloged IIN ranges'
        : lengthOk
          ? `${brand.name} — length ${cleaned.length} matches brand spec`
          : `${brand.name} expects ${brand.lengths.join(' or ')} digits, got ${cleaned.length}`,
    },
  ]
  const verdictLine = ok
    ? `Structurally valid ${brand!.name} number — well-formed, not proof the account exists.`
    : 'Card number failed structural validation — see checks below.'
  const summary = [
    `Formatted: ${groupCard(cleaned)}`,
    `Brand: ${brandText}`,
    ...checks.map((c) => `${c.label}: ${c.ok ? 'PASS' : 'FAIL'} — ${c.detail}`),
    '',
    verdictLine,
  ].join('\n')
  return { ok, formatted: groupCard(cleaned), brandText, summary, checks }
}

function StatusGlyph({ ok }: { ok: boolean }) {
  return ok ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="#16a34a" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="#dc2626" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </svg>
  )
}


// ─────────────────────────── Credit Card Validator (Luhn + IIN) ───────────────────────────

interface CardBrand { name: string; test: (d: string) => boolean; lengths: number[] }

const CARD_BRANDS: CardBrand[] = [
  { name: 'Visa', test: (d) => d.startsWith('4'), lengths: [13, 16, 19] },
  { name: 'Mastercard', test: (d) => /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/.test(d), lengths: [16] },
  { name: 'American Express', test: (d) => /^3[47]/.test(d), lengths: [15] },
  { name: 'Discover', test: (d) => /^(6011|64[4-9]|65|622(12[6-9]|1[3-9]\d|[2-8]\d\d|9[01]\d|92[0-5]))/.test(d), lengths: [16, 17, 18, 19] },
  { name: 'JCB', test: (d) => /^(352[89]|35[3-8]\d)/.test(d), lengths: [16, 17, 18, 19] },
  { name: 'Diners Club', test: (d) => /^3(0[0-5]|09[5-9]|6|8|9)/.test(d), lengths: [14, 16, 17, 18, 19] },
  { name: 'UnionPay', test: (d) => /^62/.test(d), lengths: [16, 17, 18, 19] },
]

function luhnCheck(digits: string): boolean {
  let sum = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48
    if (double) { n *= 2; if (n > 9) n -= 9 }
    sum += n
    double = !double
  }
  return sum % 10 === 0
}

function groupCard(digits: string): string {
  if (/^3[47]/.test(digits) && digits.length === 15) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 10)} ${digits.slice(10)}`
  }
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim()
}

function validateCardNumber(input: string): string {
  const cleaned = input.replace(/[\s-]/g, '')
  if (!cleaned) return ''
  if (!/^\d{12,19}$/.test(cleaned)) {
    return `⚠️ Not card-number-shaped: after stripping spaces and dashes it must be 12-19 digits (got ${cleaned.replace(/\D/g, '').length} digit${cleaned.replace(/\D/g, '').length === 1 ? '' : 's'}${cleaned.length > 32 ? ', input too long' : ''}).`
  }
  const brand = CARD_BRANDS.find((b) => b.test(cleaned))
  const luhnOk = luhnCheck(cleaned)
  const lines = [
    `Formatted:  ${groupCard(cleaned)}`,
    `Brand:      ${brand ? brand.name : 'Unrecognized IIN range (card is valid elsewhere in the world — only Visa/MC/Amex/Discover/JCB/Diners/UnionPay prefixes are cataloged)'}`,
    `Length:     ${cleaned.length} digits${brand ? ` (${brand.name} expects ${brand.lengths.join(' or ')})` : ''}`,
    `Luhn:       ${luhnOk ? 'checksum PASS ✓' : 'checksum FAIL ✗'}`,
  ]
  if (brand && brand.lengths.includes(cleaned.length) && luhnOk) {
    lines.push('', `✅ Structurally valid ${brand.name} number — well-formed, not proof the account exists.`)
  } else if (brand && !brand.lengths.includes(cleaned.length)) {
    lines.push('', `❌ Prefix says ${brand.name} but the length is wrong for that brand (expected ${brand.lengths.join(' or ')}).`)
  } else if (!luhnOk) {
    lines.push('', '❌ Luhn checksum does not total to a multiple of 10 — a digit is missing, extra, or mistyped.')
  } else {
    lines.push('', `✅ Passes Luhn with a plausible length, but the prefix is not in the cataloged IIN ranges.`)
  }
  return lines.join('\n')
}

export function CreditCardValidatorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tuiFromEntry(CreditCardValidatorL10n, locale, key, fb)
  const [input, setInput] = useState('4111 1111 1111 1111')
  const pristineRef = useRef(true)
  useEffect(() => {
    if (pristineRef.current) setInput(L('defaultInput', '4111 1111 1111 1111'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale])

  const result = useMemo(() => analyzeCardNumber(input), [input])
  const verdictText = result
    ? result.ok
      ? 'Valid card format — Luhn checksum and brand length pass'
      : 'Validation failed — one or more checks below did not pass'
    : ''

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="cc-input" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Card number')}</label>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => { pristineRef.current = false; setInput('4111 1111 1111 1111') }} className="btn btn-secondary px-3 py-1.5 text-xs">
              {L('loadSample', 'Load Sample')}
            </button>
            <button type="button" onClick={() => { pristineRef.current = false; setInput('') }} className="btn btn-secondary px-3 py-1.5 text-xs" disabled={!input}>
              {t(locale, 'textToolClear')}
            </button>
          </div>
        </div>
        <input
          id="cc-input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          value={input}
          onChange={(e) => { pristineRef.current = false; setInput(e.target.value) }}
          placeholder="4111 1111 1111 1111"
          className="w-full rounded-lg border p-4 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
          style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
        />
      </div>

      {result && (
        <div className="space-y-4" role="status" aria-live="polite">
          <div
            className={`flex items-center gap-3 rounded-xl border p-4 font-semibold ${result.ok ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-900/50 dark:bg-green-950/30 dark:text-green-200' : 'border-red-200 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300'}`}
          >
            <StatusGlyph ok={result.ok} />
            <span>{verdictText}</span>
          </div>

          <div className="rounded-xl border divide-y" style={{ borderColor: 'rgb(var(--border))' }}>
            {result.checks.map((c, i) => (
              <div key={i} className="flex items-start gap-3 p-3.5 text-sm">
                <StatusGlyph ok={c.ok} />
                <div className="min-w-0">
                  <div className="font-medium" style={{ color: 'rgb(var(--text))' }}>{c.label}</div>
                  <div className="text-xs" style={{ color: 'rgb(var(--text-muted))' }}>{c.detail}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ResultCard label="Formatted" value={result.formatted} />
            <ResultCard label="Brand" value={result.brandText} />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('outputLabel', 'Validation result')}</span>
            <CopyButton value={result.summary} label={L('copy', 'Copy')} />
          </div>
        </div>
      )}
      <ResultActions summary={result?.summary ?? ''} filename="card-validation.txt" downloadContent={result?.summary ?? ''} disabled={!result} />
      <CalculatorNote>{L('note', '🔒 Format check only: Luhn checksum plus brand prefix/length rules, computed entirely in your browser. "Valid" means well-formed — it says nothing about whether the account exists, and nothing is ever sent anywhere.')}</CalculatorNote>
    </div>
  )
}
