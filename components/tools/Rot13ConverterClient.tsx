'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { t } from '@/lib/i18n'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { Rot13ConverterL10n } from '@/lib/i18n/tools-l10n/rot13-converter'
import { txtVars, outVars } from './batch32Tools.shared'

// ─────────────────────────── ROT13 Converter ───────────────────────────

function rotTransform(text: string, shift: number, rot5: boolean): string {
  let out = ''
  for (const ch of text) {
    const c = ch.charCodeAt(0)
    if (c >= 65 && c <= 90) out += String.fromCharCode(((c - 65 + shift) % 26 + 26) % 26 + 65)
    else if (c >= 97 && c <= 122) out += String.fromCharCode(((c - 97 + shift) % 26 + 26) % 26 + 97)
    else if (rot5 && c >= 48 && c <= 57) out += String.fromCharCode(((c - 48 + 5) % 10) + 48)
    else out += ch
  }
  return out
}

export function Rot13ConverterClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tuiFromEntry(Rot13ConverterL10n, locale, key, fb)
  const [input, setInput] = useState('The quick brown fox jumps over 13 lazy dogs.')
  const [shift, setShift] = useState(13)
  const [rot5, setRot5] = useState(false)

  const output = useMemo(() => {
    if (input.length > 200_000) return `⚠️ ${L('tooLarge', 'Input is too large — the supported size is up to 200,000 characters.')}`
    return rotTransform(input, shift, rot5)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, shift, rot5, locale])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <label htmlFor="rot-shift" className="flex items-center gap-2 text-sm" style={{ color: 'rgb(var(--text-muted))' }}>
          {L('shiftLabel', 'Shift')}
          <input
            id="rot-shift" type="range" min={1} max={25} step={1} value={shift}
            onChange={(e) => setShift(Number(e.target.value))}
            className="w-32 accent-brand-600"
            aria-valuetext={String(shift)}
          />
          <span className="w-14 font-mono font-semibold tabular-nums" style={{ color: 'rgb(var(--text))' }}>
            {shift === 13 ? 'ROT13' : `ROT${shift}`}
          </span>
        </label>
        <label className="flex items-center gap-2 text-sm" style={{ color: 'rgb(var(--text-muted))' }}>
          <input type="checkbox" checked={rot5} onChange={(e) => setRot5(e.target.checked)} className="h-4 w-4 accent-brand-600" />
          {L('rot5Label', 'Also rotate digits by 5 (ROT5)')}
        </label>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="rot-in" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Input text')}</label>
          {input && <button type="button" onClick={() => setInput('')} className="-my-1 rounded-md px-2 py-1.5 text-xs text-muted-ink hover:text-red-500">{L('clear', 'Clear')}</button>}
        </div>
        <textarea id="rot-in" value={input} onChange={(e) => setInput(e.target.value)} rows={6}
          placeholder={'The quick brown fox…'}
          className="w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2"
          style={txtVars} />
      </div>

      <div role="status" aria-live="polite">
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="rot-out" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('outputLabel', 'Output')}</label>
          <CopyButton value={output} disabled={!output} />
        </div>
        <textarea id="rot-out" readOnly value={output} rows={6}
          placeholder={t(locale, 'textToolResultPlaceholder')}
          className="w-full rounded-lg border-2 p-4 font-mono text-sm outline-none"
          style={outVars} />
      </div>
      <CalculatorNote>{L('note', '🔁 ROT13 is its own inverse — paste the output back to decode. Any other ROT-N shift undoes with 26 − N (ROT7 decodes with ROT19). Case is preserved; digits pass through untouched unless ROT5 is enabled, which is likewise self-inverse.')}</CalculatorNote>
    </div>
  )
}
