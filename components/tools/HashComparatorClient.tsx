'use client'

import { useMemo, useState } from 'react'
import { CalculatorField, CalculatorNote, ResultCard } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { HashComparatorL10n } from '@/lib/i18n/tools-l10n/hash-comparator'

const tui = makeRegistryTui({ 'hash-comparator': HashComparatorL10n })

// ── Hash Comparator ──
export function HashComparatorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('hash-comparator', locale, key, fb)
  const [expected, setExpected] = useState('')
  const [actual, setActual] = useState('')

  const result = useMemo(() => {
    const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '')
    const a = norm(expected)
    const b = norm(actual)
    if (!a || !b) return null
    if (a.length !== b.length) return { match: false, note: L('lenDiff', 'Different lengths — cannot be the same digest.') }
    // 恒时比较:异或累积所有字节差,避免提前返回造成的 timing 泄漏
    let diff = 0
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
    return { match: diff === 0, note: '' }
  }, [expected, actual])

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 md:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorField id="hc-exp" type="text" label={L('expectedLabel', 'Expected hash (from publisher)')} value={expected} onChange={setExpected} placeholder="e3b0c442…" />
        <CalculatorField id="hc-act" type="text" label={L('actualLabel', 'Actual hash (you computed)')} value={actual} onChange={setActual} placeholder="e3b0c442…" />
      </div>

      {result && (
        <div role="status" aria-live="polite">
          <ResultCard label={L('verdict', 'Verdict')}
            highlight={result.match}
            error={!result.match}
            value={result.match ? `✓ ${L('match', 'MATCH — digests are identical')}` : `✗ ${L('mismatch', 'MISMATCH — do not trust this file')}`}
          />
          {!result.match && !result.note && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
              ⚠️ {L('mismatchWarn', 'A mismatch on a downloaded file can mean corruption or tampering. Re-download from the official source and compare again.')}
            </p>
          )}
        </div>
      )}
      <CalculatorNote>{L('note', '🛡️ Comparison is constant-time: every byte is XOR-checked even after a difference appears, so response timing reveals nothing about where hashes diverge. Case and spaces are normalized first.')}</CalculatorNote>
    </div>
  )
}
