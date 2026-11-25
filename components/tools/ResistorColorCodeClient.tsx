'use client'

import { useMemo, useState } from 'react'
import { ResultCard, CalculatorNote } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { fmtNum } from '@/lib/format'
import { ResistorColorCodeCalculatorL10n } from '@/lib/i18n/tools-l10n/resistor-color-code-calculator'
import { cap, selectStyle } from './batch33Tools.shared'

// ══════════════════ Resistor Color Code(自定义)══════════════════

/** 工程单位格式化:4700 Ω → "4.70 kΩ"(与 batch33Calculators 同款) */
function fmtEng(n: number, unit: string, digits = 2): string {
  if (!isFinite(n)) return '—'
  const abs = Math.abs(n)
  if (abs === 0) return `0 ${unit}`
  if (abs < 1) return `${fmtNum(n * 1e3, digits)} ${unit}`
  if (abs < 1e3) return `${fmtNum(n, digits)} ${unit}`
  if (abs < 1e6) return `${fmtNum(n / 1e3, digits)} k${unit}`
  if (abs < 1e9) return `${fmtNum(n / 1e6, digits)} M${unit}`
  return `${fmtNum(n / 1e9, digits)} G${unit}`
}

const DIGIT_COLORS = [
  { key: 'black', digit: 0, hex: '#1f2937' },
  { key: 'brown', digit: 1, hex: '#7c4a21' },
  { key: 'red', digit: 2, hex: '#dc2626' },
  { key: 'orange', digit: 3, hex: '#f97316' },
  { key: 'yellow', digit: 4, hex: '#facc15' },
  { key: 'green', digit: 5, hex: '#16a34a' },
  { key: 'blue', digit: 6, hex: '#2563eb' },
  { key: 'violet', digit: 7, hex: '#7c3aed' },
  { key: 'grey', digit: 8, hex: '#9ca3af' },
  { key: 'white', digit: 9, hex: '#f8fafc' },
] as const

const TOLERANCES = [
  { key: 'brown', pct: 1 }, { key: 'red', pct: 2 }, { key: 'orange', pct: 0.05 },
  { key: 'yellow', pct: 0.02 }, { key: 'green', pct: 0.5 }, { key: 'blue', pct: 0.25 },
  { key: 'violet', pct: 0.1 }, { key: 'grey', pct: 0.01 }, { key: 'gold', pct: 5 },
  { key: 'silver', pct: 10 },
] as const

const TEMPCO = [
  { key: 'brown', ppm: 100 }, { key: 'red', ppm: 50 }, { key: 'orange', ppm: 15 },
  { key: 'yellow', ppm: 25 }, { key: 'blue', ppm: 10 }, { key: 'violet', ppm: 5 },
] as const

const GOLD_HEX = '#d4af37'

const SILVER_HEX = '#c8cdd4'

function colorHex(key: string): string {
  const d = DIGIT_COLORS.find((c) => c.key === key)
  if (d) return d.hex
  if (key === 'gold') return GOLD_HEX
  if (key === 'silver') return SILVER_HEX
  return '#94a3b8'
}

/** 色环条 → 电阻可视化(纯 div,无浏览器 API) */
function ResistorGraphic({ stripes, tolIndex }: { stripes: string[]; tolIndex: number }) {
  return (
    <div className="flex items-center justify-center py-2" aria-hidden="true">
      <div className="h-1 w-10 rounded-full bg-slate-400 dark:bg-slate-600 sm:w-14" />
      <div
        className="flex h-14 w-52 items-center rounded-full sm:w-60"
        style={{ backgroundColor: '#e6c39a', boxShadow: 'inset 0 -5px 8px rgba(0,0,0,0.18)' }}
      >
        <div className="flex h-full w-full items-center pl-4">
          {stripes.map((s, i) => (
            <div
              key={`${s}-${i}`}
              className={`h-full rounded-sm ${i === tolIndex ? 'ml-auto mr-4' : 'mr-2.5'}`}
              style={{ width: 9, backgroundColor: colorHex(s) }}
            />
          ))}
        </div>
      </div>
      <div className="h-1 w-10 rounded-full bg-slate-400 dark:bg-slate-600 sm:w-14" />
    </div>
  )
}

/** "4.7k" / "470" / "1.2M" / "0.22" → 欧姆;无法解析返回 null */
function parseOhms(s: string): number | null {
  const t = s.trim().replace(/[Ωω]/g, '')
  const m = t.match(/^(\d+(?:\.\d+)?)\s*(G|M|k|K|R)?$/)
  if (!m) return null
  const base = parseFloat(m[1])
  const mult = m[2] === 'G' ? 1e9 : m[2] === 'M' ? 1e6 : m[2] === 'k' || m[2] === 'K' ? 1e3 : 1
  const v = base * mult
  return v > 0 && v < 1e10 ? v : null
}

/** 阻值 → 前段色环(数字环 + 倍率环);越界返回 null */
function encodeValueBands(v: number, sig: 2 | 3): { keys: string[]; nominal: number } | null {
  if (!(v > 0) || !isFinite(v)) return null
  const exp = Math.floor(Math.log10(v))
  let s = Math.round(v / Math.pow(10, exp - sig + 1))
  let e = exp
  if (s >= Math.pow(10, sig)) {
    s /= 10
    e += 1
  }
  const multExp = e - sig + 1
  if (multExp > 9 || multExp < -2) return null
  const multKey = multExp === -1 ? 'gold' : multExp === -2 ? 'silver' : DIGIT_COLORS[multExp].key
  const digitKeys = String(s)
    .padStart(sig, '0')
    .split('')
    .map((ch) => DIGIT_COLORS[+ch].key)
  return { keys: [...digitKeys, multKey], nominal: s * Math.pow(10, multExp) }
}

export function ResistorColorCodeClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tuiFromEntry(ResistorColorCodeCalculatorL10n, locale, key, fb)

  const [mode, setMode] = useState<'decode' | 'encode'>('decode')
  const [bandCount, setBandCount] = useState<4 | 5 | 6>(4)
  const [bands, setBands] = useState<string[]>(['yellow', 'violet', 'red', 'gold'])
  // encode(反解)侧
  const [encInput, setEncInput] = useState('4.7k')
  const [encTol, setEncTol] = useState<string>('gold')
  const [encSig, setEncSig] = useState<2 | 3>(2)

  const bandsForCount = (count: 4 | 5 | 6): string[] =>
    count === 4
      ? ['yellow', 'violet', 'red', 'gold']
      : count === 5
        ? ['yellow', 'violet', 'black', 'red', 'gold']
        : ['yellow', 'violet', 'black', 'red', 'gold', 'brown']

  const changeBandCount = (count: 4 | 5 | 6) => {
    setBandCount(count)
    setBands(bandsForCount(count))
  }

  const setBand = (i: number, key: string) => {
    setBands((prev) => prev.map((b, j) => (j === i ? key : b)))
  }

  // decode:色环 → 阻值
  const decoded = useMemo(() => {
    const digitCount = bandCount >= 5 ? 3 : 2
    const digits: (number | undefined)[] = bands.slice(0, digitCount).map((c) => {
      const d = DIGIT_COLORS.find((x) => x.key === c)
      return d ? (d.digit as number) : undefined
    })
    if (digits.some((d) => d === undefined)) return null
    const multKey = bands[digitCount]
    let multExp: number | undefined = DIGIT_COLORS.find((x) => x.key === multKey)?.digit
    if (multExp === undefined) {
      if (multKey === 'gold') multExp = -1
      else if (multKey === 'silver') multExp = -2
      else return null
    }
    let nominal = 0
    for (const d of digits) nominal = nominal * 10 + (d as number)
    nominal *= Math.pow(10, multExp)
    const tol = TOLERANCES.find((t) => t.key === bands[digitCount + 1])?.pct
    if (tol === undefined) return null
    const tempco = bandCount === 6 ? TEMPCO.find((t) => t.key === bands[bandCount - 1])?.ppm : undefined
    if (bandCount === 6 && tempco === undefined) return null
    return { nominal, tol, tempco }
  }, [bands, bandCount])

  // encode:阻值 → 色环
  const encoded = useMemo(() => {
    const v = parseOhms(encInput)
    if (v === null) return null
    return encodeValueBands(v, encSig)
  }, [encInput, encSig])

  const colorName = (key: string) => L(`color.${key}`, cap(key))

  const bandSelect = (index: number, labelKey: string, labelFb: string, options: readonly string[]) => (
    <div key={labelKey}>
      <label htmlFor={`band-${index}`} className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
        {L(labelKey, labelFb)}
      </label>
      <div className="flex items-center gap-2">
        <span className="h-6 w-6 shrink-0 rounded border" style={{ backgroundColor: colorHex(bands[index]), borderColor: 'rgb(var(--border-strong))' }} aria-hidden="true" />
        <select
          id={`band-${index}`}
          value={bands[index]}
          onChange={(e) => setBand(index, e.target.value)}
          className="w-full rounded-lg border p-2.5 text-sm shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
          style={selectStyle}
        >
          {options.map((o) => (
            <option key={o} value={o}>{colorName(o)}</option>
          ))}
        </select>
      </div>
    </div>
  )

  const digitKeys = ['brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'] // 首环不为黑(0 打头无意义)
  const allDigitKeys = DIGIT_COLORS.map((d) => d.key)
  const multOptions = [...allDigitKeys, 'gold', 'silver']
  const tolOptions = TOLERANCES.map((t) => t.key)
  const tempOptions = TEMPCO.map((t) => t.key)

  const decodedTolIndex = bandCount >= 5 ? 4 : 3

  return (
    <div className="space-y-5">
      {/* 模式切换 */}
      <div className="flex flex-wrap gap-2">
        {([['decode', 'modeDecode', 'Bands → Value'], ['encode', 'modeEncode', 'Value → Bands']] as const).map(([m, key, fb]) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              mode === m
                ? 'border-brand-600 bg-brand-600 text-white hover:bg-brand-700'
                : 'border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100 dark:border-brand-500/50 dark:bg-brand-950/40 dark:text-brand-300'
            }`}
          >
            {L(key, fb)}
          </button>
        ))}
      </div>

      {mode === 'decode' ? (
        <>
          {/* 环数 */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('bandsCount', 'Band count')}</span>
            {([4, 5, 6] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => changeBandCount(n)}
                aria-pressed={bandCount === n}
                className={`h-9 w-11 rounded-lg border text-sm font-semibold transition-colors ${
                  bandCount === n ? 'border-brand-600 bg-brand-600 text-white' : ''
                }`}
                style={bandCount === n ? undefined : selectStyle}
              >
                {n}
              </button>
            ))}
          </div>

          {/* 电阻可视化 */}
          <ResistorGraphic stripes={bands} tolIndex={decodedTolIndex} />

          {/* 色环选择 */}
          <div className="grid grid-cols-1 gap-3 rounded-lg p-4 sm:grid-cols-3" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
            {bandSelect(0, 'band.d1', 'Band 1 (digit)', digitKeys)}
            {bandSelect(1, 'band.d2', 'Band 2 (digit)', allDigitKeys)}
            {bandCount >= 5 && bandSelect(2, 'band.d3', 'Band 3 (digit)', allDigitKeys)}
            {bandSelect(bandCount >= 5 ? 3 : 2, 'band.mult', 'Multiplier band', multOptions)}
            {bandSelect(bandCount >= 5 ? 4 : 3, 'band.tol', 'Tolerance band', tolOptions)}
            {bandCount === 6 && bandSelect(5, 'band.temp', 'Temp coeff. band', tempOptions)}
          </div>

          <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {decoded ? (
              <>
                <ResultCard
                  label={L('valueLabel', 'Resistance')}
                  value={`${fmtEng(decoded.nominal, 'Ω')} ±${decoded.tol}%`}
                  highlight
                />
                <ResultCard
                  label={L('tolLabel', 'Tolerance')}
                  value={`±${decoded.tol}% (−${fmtNum(decoded.nominal * decoded.tol / 100, 2)} / +${fmtNum(decoded.nominal * decoded.tol / 100, 2)} Ω)`}
                />
                <ResultCard
                  label={L('minLabel', 'Minimum')}
                  value={`${fmtEng(decoded.nominal * (1 - decoded.tol / 100), 'Ω')}`}
                />
                <ResultCard
                  label={L('maxLabel', 'Maximum')}
                  value={`${fmtEng(decoded.nominal * (1 + decoded.tol / 100), 'Ω')}`}
                />
                {bandCount === 6 && (
                  <ResultCard
                    label={L('tempLabel', 'Temperature coefficient')}
                    value={decoded.tempco !== undefined ? `${decoded.tempco} ppm/K` : '—'}
                  />
                )}
              </>
            ) : (
              <ResultCard
                label={L('valueLabel', 'Resistance')}
                value={`⚠️ ${L('errBands', 'Could not decode that band combination — check the selected colors')}`}
                error
              />
            )}
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 rounded-lg p-4 sm:grid-cols-3" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
            <div>
              <label htmlFor="enc-value" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
                {L('encInput', 'Resistance (e.g. 4.7k, 470, 1.2M)')}
              </label>
              <input
                id="enc-value"
                type="text"
                value={encInput}
                onChange={(e) => setEncInput(e.target.value)}
                placeholder="4.7k"
                className="w-full rounded-lg border p-3 font-mono text-sm shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
                style={selectStyle}
              />
            </div>
            <div>
              <label htmlFor="enc-tol" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
                {L('encTol', 'Tolerance')}
              </label>
              <select
                id="enc-tol"
                value={encTol}
                onChange={(e) => setEncTol(e.target.value)}
                className="w-full rounded-lg border p-3 text-sm shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
                style={selectStyle}
              >
                {TOLERANCES.map((t) => (
                  <option key={t.key} value={t.key}>{colorName(t.key)} ±{t.pct}%</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="enc-bands" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
                {L('encBands', 'Band count')}
              </label>
              <select
                id="enc-bands"
                value={encSig === 2 ? '4' : '5'}
                onChange={(e) => setEncSig(e.target.value === '5' ? 3 : 2)}
                className="w-full rounded-lg border p-3 text-sm shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
                style={selectStyle}
              >
                <option value="4">4</option>
                <option value="5">5</option>
              </select>
            </div>
          </div>

          {encoded ? (
            <>
              <ResistorGraphic stripes={[...encoded.keys, encTol]} tolIndex={encoded.keys.length} />
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('colorNames', 'Band colors')}:</span>
                {[...encoded.keys, encTol].map((k, i) => (
                  <span
                    key={`${k}-${i}`}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                    style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text))' }}
                  >
                    <span className="h-3.5 w-3.5 rounded-sm border" style={{ backgroundColor: colorHex(k), borderColor: 'rgba(0,0,0,0.15)' }} aria-hidden="true" />
                    {colorName(k)}
                  </span>
                ))}
              </div>
              <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ResultCard
                  label={L('valueLabel', 'Resistance')}
                  value={`${fmtEng(encoded.nominal, 'Ω')} ±${TOLERANCES.find((t) => t.key === encTol)?.pct ?? 5}%`}
                  highlight
                />
              </div>
            </>
          ) : (
            <ResultCard label={L('valueLabel', 'Resistance')} value={`⚠️ ${L('encErr', 'Could not parse that value — try 470, 4.7k, 1M, or 0.22')}`} error />
          )}
        </>
      )}

      <CalculatorNote>
        {L(
          'note',
          '📖 Read from the end with the wider gap: the gold or silver tolerance band sits on the right. Five bands add a third digit (±1% parts); the rare sixth band is temperature drift in ppm/K. A ±5% 470 Ω part may legally read anywhere from 446.5 to 493.5 Ω — measure out of circuit.',
        )}
      </CalculatorNote>
    </div>
  )
}
