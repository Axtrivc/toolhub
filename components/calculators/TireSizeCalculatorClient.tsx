'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { TireSizeCalculatorL10n } from '@/lib/i18n/tools-l10n/tire-size-calculator'

// ── 轮胎规格计算器:225/45R17 → 直径/周长/每英里转数;两规格对比 → 时速表偏差 ──
export const TireSizeCalculatorClient = makeCalculatorClient({
  slug: 'tire-size-calculator',
  l10n: TireSizeCalculatorL10n,
  inputs: [
    { key: 'tire1', label: 'Current tire', default: '225/45R17', type: 'text', placeholder: '225/45R17' },
    { key: 'tire2', label: 'New tire (leave blank to skip compare)', default: '235/45R17', type: 'text', placeholder: '235/45R17' },
    { key: 'speed', label: 'Reference speed', suffix: 'mph', default: '60', slider: { min: 10, max: 90, step: 5 } },
  ],
  outputs: [
    { key: 'd1', label: 'Current diameter' },
    { key: 'd2', label: 'New diameter' },
    { key: 'diffPct', label: 'Diameter change', highlight: true },
    { key: 'speedoAt', label: 'Speedo reading (at your true speed)' },
    { key: 'trueAt', label: 'True speed (when speedo shows reference)' },
    { key: 'revs', label: 'Revolutions per mile' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(TireSizeCalculatorL10n, locale, k, fb)
    // 解析 P215/65R15 / 225/45ZR17 / 225/45-17.5(轮毂允许小数)
    const parseTire = (s: string): { width: number; aspect: number; rim: number } | null => {
      const m = s.trim().match(/([1-9]\d{2})\s*\/\s*(\d{2,3})\s*(?:Z?R|[-–])?\s*(\d{1,2}(?:\.\d)?)/i)
      if (!m) return null
      const width = parseInt(m[1], 10)
      const aspect = parseInt(m[2], 10)
      const rim = parseFloat(m[3])
      if (width < 100 || width > 400 || aspect < 20 || aspect > 95 || rim < 8 || rim > 30) return null
      return { width, aspect, rim }
    }
    const dims = (t: { width: number; aspect: number; rim: number }) => {
      const sidewall = t.width * (t.aspect / 100) // mm
      const diameter = t.rim * 25.4 + 2 * sidewall // mm
      const circumference = Math.PI * diameter // mm
      const revs = 1609344 / circumference // 1 英里 = 1,609,344 mm
      return { sidewall, diameter, circumference, revs }
    }
    const fmtD = (mm: number) => `${fmtNum(mm, 0)} mm · ${fmtNum(mm / 25.4, 2)} in`
    const t1 = parseTire(v.tire1)
    if (!t1) {
      return { d1: `⚠️ ${L('errSpec', 'Enter the tire as WIDTH/ASPECT R RIM, e.g. 225/45R17')}`, d2: '—', diffPct: '—', speedoAt: '—', trueAt: '—', revs: '—' }
    }
    const a = dims(t1)
    const speed = Number(v.speed)
    if (!isFinite(speed) || speed <= 0) {
      return { d1: fmtD(a.diameter), d2: '—', diffPct: `⚠️ ${L('errSpeed', 'Reference speed must be positive')}`, speedoAt: '—', trueAt: '—', revs: '—' }
    }
    const t2raw = v.tire2.trim()
    const base = {
      d1: fmtD(a.diameter),
      revs: `${fmtNum(a.revs, 0)} rev/mi`,
    }
    if (t2raw === '') {
      return { ...base, d2: L('noSecond', '— enter a second size to compare'), diffPct: '—', speedoAt: '—', trueAt: '—' }
    }
    const t2 = parseTire(t2raw)
    if (!t2) {
      return { ...base, d2: `⚠️ ${L('errSpec2', 'Second tire unparseable — use e.g. 235/45R17')}`, diffPct: '—', speedoAt: '—', trueAt: '—' }
    }
    const b = dims(t2)
    const ratio = b.diameter / a.diameter
    const pct = (ratio - 1) * 100
    // 时速表按转速推算:大胎 → 每英里转数变少 → 表显偏低
    return {
      ...base,
      d2: fmtD(b.diameter),
      diffPct: `${pct >= 0 ? '+' : ''}${fmtNum(pct, 2)}%`,
      speedoAt: `${fmtNum(speed / ratio, 1)} mph (true ${fmtNum(speed, 0)})`,
      trueAt: `${fmtNum(speed, 0)} shown → ${fmtNum(speed * ratio, 1)} mph`,
      revs: `${fmtNum(a.revs, 0)} → ${fmtNum(b.revs, 0)} rev/mi`,
    }
  },
  presets: [
    { label: 'Plus-size one step', values: { tire1: '225/45R17', tire2: '235/45R17', speed: '60' } },
    { label: 'Taller sidewall (comfort)', values: { tire1: '225/45R17', tire2: '225/50R17', speed: '60' } },
    { label: 'Truck all-terrain swap', values: { tire1: '265/70R17', tire2: '285/70R17', speed: '65' } },
  ],
  chart: { kind: 'compare', title: 'Diameter: current vs new' },
  compare: (v) => {
    const parseTire = (s: string) => {
      const m = s.trim().match(/([1-9]\d{2})\s*\/\s*(\d{2,3})\s*(?:Z?R|[-–])?\s*(\d{1,2}(?:\.\d)?)/i)
      if (!m) return null
      return { width: parseInt(m[1], 10), aspect: parseInt(m[2], 10), rim: parseFloat(m[3]) }
    }
    const dims = (t: { width: number; aspect: number; rim: number }) =>
      t.rim * 25.4 + 2 * t.width * (t.aspect / 100)
    const t1 = parseTire(v.tire1)
    const t2 = v.tire2.trim() ? parseTire(v.tire2) : null
    if (!t1) return null
    const rows = [{ label: `Current ${v.tire1.trim()}`, value: dims(t1), color: 'var(--chart-coral)' }]
    if (t2) rows.push({ label: `New ${v.tire2.trim()}`, value: dims(t2), color: 'var(--chart-teal)' })
    return {
      rows: rows.map((r) => ({ label: r.label, segments: [{ label: 'Diameter', value: r.value, color: r.color }] })),
      formatTotal: (n) => `${Math.round(n)} mm`,
    }
  },
  note: '📏 225/45R17: 225 mm section width, 45% aspect ratio (sidewall = 225 × 0.45 = 101 mm) on a 17-inch rim; diameter = rim × 25.4 + 2 × sidewall. A +3% diameter rule of thumb is the usual tolerance — beyond that the speedo reads low and gearing changes.',
})
