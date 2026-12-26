'use client'

import { useCallback, useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { randInt } from './batch34Tools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { ColorPaletteGeneratorL10n } from '@/lib/i18n/tools-l10n/color-palette-generator'
import { CalculatorField } from '@/components/calculator/CalculatorField'

const tui = makeRegistryTui({ 'color-palette-generator': ColorPaletteGeneratorL10n })

// ══════════════════════ 🎨 Color Palette Generator ══════════════════════

type Scheme = 'analogous' | 'complementary' | 'split' | 'triadic' | 'monochrome'

const SCHEMES: { value: Scheme; key: string; fb: string }[] = [
  { value: 'analogous', key: 'schemeAnalogous', fb: 'Analogous' },
  { value: 'complementary', key: 'schemeComplementary', fb: 'Complementary' },
  { value: 'split', key: 'schemeSplit', fb: 'Split-complementary' },
  { value: 'triadic', key: 'schemeTriadic', fb: 'Triadic' },
  { value: 'monochrome', key: 'schemeMonochrome', fb: 'Monochrome' },
]

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255, gn = g / 255, bn = b / 255
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6
  else if (max === gn) h = ((bn - rn) / d + 2) / 6
  else h = ((rn - gn) / d + 4) / 6
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) }
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100, ln = l / 100
  const k = (n: number) => (n + ((h / 360) * 12)) % 12
  const a = sn * Math.min(ln, 1 - ln)
  const f = (n: number) => {
    const v = ln - a * Math.max(-1, Math.min(Math.min(k(n) - 3, 9 - k(n)), 1))
    return Math.round(255 * v).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi)

/** 色板角色英文兜底(l10n 缺译时展示) */
const ROLE_FB: Record<string, string> = {
  'role.base': 'Base',
  'role.h+30': '+30°', 'role.h-30': '−30°', 'role.h+60': '+60°', 'role.h-60': '−60°',
  'role.complement': 'Complement', 'role.tint': 'Tint', 'role.shade': 'Shade', 'role.tintComp': 'Complement tint',
  'role.h+150': '+150°', 'role.h+210': '+210°', 'role.h+120': '+120°', 'role.h+240': '+240°',
  'role.darker': 'Darker', 'role.dark': 'Dark', 'role.light': 'Light', 'role.lighter': 'Lighter',
}

/** 每个色板条目:role 是 l10n key;h/s/l 经 hslToHex 输出 */
interface SwatchDef { role: string; h: number; s: number; l: number }

function buildPalette(baseHex: string, scheme: Scheme): SwatchDef[] {
  const rgb = hexToRgb(baseHex)!
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b)
  const at = (dh: number, dl = 0) => ({ h: (h + dh + 360) % 360, s: clamp(s, 0, 100), l: clamp(l + dl, 4, 96) })
  switch (scheme) {
    case 'analogous':
      return [
        { role: 'role.h-60', ...at(-60) },
        { role: 'role.h-30', ...at(-30) },
        { role: 'role.base', h, s, l },
        { role: 'role.h+30', ...at(30) },
        { role: 'role.h+60', ...at(60) },
      ]
    case 'complementary':
      return [
        { role: 'role.base', h, s, l },
        { role: 'role.complement', ...at(180) },
        { role: 'role.tint', ...at(0, 18) },
        { role: 'role.shade', ...at(0, -18) },
        { role: 'role.tintComp', ...at(180, 18) },
      ]
    case 'split':
      return [
        { role: 'role.base', h, s, l },
        { role: 'role.h+150', ...at(150) },
        { role: 'role.h+210', ...at(210) },
        { role: 'role.tint', ...at(0, 18) },
        { role: 'role.shade', ...at(0, -18) },
      ]
    case 'triadic':
      return [
        { role: 'role.base', h, s, l },
        { role: 'role.h+120', ...at(120) },
        { role: 'role.h+240', ...at(240) },
        { role: 'role.tint', ...at(0, 18) },
        { role: 'role.shade', ...at(0, -18) },
      ]
    case 'monochrome':
    default:
      return [
        { role: 'role.darker', h, s: clamp(s, 0, 100), l: clamp(l - 32, 6, 96) },
        { role: 'role.dark', h, s: clamp(s, 0, 100), l: clamp(l - 16, 8, 96) },
        { role: 'role.base', h, s, l },
        { role: 'role.light', h, s: clamp(s, 0, 100), l: clamp(l + 16, 4, 94) },
        { role: 'role.lighter', h, s: clamp(s, 0, 100), l: clamp(l + 32, 4, 96) },
      ]
  }
}

export function ColorPaletteGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('color-palette-generator', locale, key, fb)

  const [hexInput, setHexInput] = useState('#3b82f6')
  const [scheme, setScheme] = useState<Scheme>('analogous')

  const validHex = useMemo(() => hexToRgb(hexInput), [hexInput])
  const baseHex = validHex ? `#${validHex.r.toString(16).padStart(2, '0')}${validHex.g.toString(16).padStart(2, '0')}${validHex.b.toString(16).padStart(2, '0')}` : ''

  const randomBase = useCallback(() => {
    // crypto 随机基色:亮度限制在 25-70,避免肉眼难辨的近黑/近白
    const h = randInt(360)
    const s = 55 + randInt(40)
    const l = 25 + randInt(45)
    setHexInput(hslToHex(h, s, l))
  }, [])

  const palette = useMemo(() => (baseHex ? buildPalette(baseHex, scheme) : []), [baseHex, scheme])

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[auto_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="cp-color" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('baseColor', 'Base color')}</label>
          <input id="cp-color" type="color" value={baseHex || '#3b82f6'} onChange={(e) => setHexInput(e.target.value)}
            className="h-11 w-20 cursor-pointer rounded-lg border" style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))' }} />
        </div>
        <div>
          <label htmlFor="cp-hex" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>HEX</label>
          <input id="cp-hex" type="text" value={hexInput} onChange={(e) => setHexInput(e.target.value)} spellCheck={false}
            placeholder="#3b82f6"
            className="w-full rounded-lg border p-3 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
            style={{ borderColor: validHex ? 'rgb(var(--border-strong))' : '#ef4444', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
          {!validHex && <p className="mt-1 text-xs text-red-500">⚠️ {L('errHex', 'Enter a 6-digit hex color like #3b82f6')}</p>}
        </div>
        <button type="button" onClick={randomBase} className="btn btn-secondary">🎲 {L('randomBase', 'Random base')}</button>
      </div>

      <div>
        <label htmlFor="cp-scheme" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('harmony', 'Harmony scheme')}</label>
        <div className="flex flex-wrap gap-2">
          {SCHEMES.map((s) => (
            <button key={s.value} type="button" onClick={() => setScheme(s.value)} aria-pressed={scheme === s.value}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                scheme === s.value ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300' : ''
              }`}
              style={scheme === s.value ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
              {L(s.key, s.fb)}
            </button>
          ))}
        </div>
      </div>

      {palette.length > 0 && (
        <div className="space-y-3">
          {palette.map((sw) => {
            const hex = sw.role === 'role.base' ? baseHex : hslToHex(sw.h, sw.s, sw.l)
            const rgb = hexToRgb(hex)!
            const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b)
            const light = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255 > 0.6
            return (
              <div key={sw.role} className="flex items-center gap-4 rounded-xl border p-3" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-card))' }}>
                {/* 窄屏色块收窄到 w-16,给右侧 rgb/hsl 留出整行宽度,避免值在括号中间折行 */}
                <div className="h-14 w-16 shrink-0 rounded-lg border sm:w-24" style={{ backgroundColor: hex, borderColor: 'rgb(var(--border))' }} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'rgb(var(--text-subtle))' }}>
                    {L(sw.role, ROLE_FB[sw.role] ?? sw.role)}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs" style={{ color: 'rgb(var(--text-muted))' }}>
                    <span className="whitespace-nowrap font-semibold" style={{ color: light ? '#111827' : '#f9fafb', backgroundColor: hex, padding: '1px 6px', borderRadius: 4 }}>{hex.toUpperCase()}</span>
                    <span className="whitespace-nowrap">rgb({rgb.r}, {rgb.g}, {rgb.b})</span>
                    <span className="whitespace-nowrap">hsl({hsl.h}, {hsl.s}%, {hsl.l}%)</span>
                  </div>
                </div>
                <CopyButton value={hex.toUpperCase()} label={L('copyHex', 'Copy')} />
              </div>
            )
          })}
        </div>
      )}
      <CalculatorNote>{L('note', '🎨 Harmony angles follow the classic color wheel: analogous ±30°/±60°, complement 180°, split 150°/210°, triadic 120°/240°. Monochrome keeps hue and saturation, stepping lightness. Every swatch shows hex, rgb(), and hsl() — copy the format your stack wants.')}</CalculatorNote>
    </div>
  )
}
