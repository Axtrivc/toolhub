'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { OhmsLawCalculatorL10n } from '@/lib/i18n/tools-l10n/ohms-law-calculator'
import { fmtEng } from './batch33Calculators.shared'

/** 空串 → NaN(供"任填两个"类输入:留空 = 未填) */
function parseOrEmpty(s: string): number {
  const t = s.trim()
  if (t === '') return NaN
  return toNumStrict(t)
}

// ── 欧姆定律:V/I/R/P 任填两个解其余 ──

/** 由恰好两个已知量解出全部四个;失败(超定/欠定/除零/开方负)返回 null */
function solveOhms(values: Record<string, string>): { V: number; I: number; R: number; P: number } | null {
  const V0 = parseOrEmpty(values.voltage)
  const I0 = parseOrEmpty(values.current)
  const R0 = parseOrEmpty(values.resistance)
  const P0 = parseOrEmpty(values.power)
  if ([V0, I0, R0, P0].filter((n) => isFinite(n)).length !== 2) return null
  let V = NaN, I = NaN, R = NaN, P = NaN
  if (isFinite(V0) && isFinite(I0)) { V = V0; I = I0; R = V / I; P = V * I }
  else if (isFinite(V0) && isFinite(R0)) { V = V0; R = R0; I = V / R; P = (V * V) / R }
  else if (isFinite(V0) && isFinite(P0)) { V = V0; P = P0; I = P / V; R = (V * V) / P }
  else if (isFinite(I0) && isFinite(R0)) { I = I0; R = R0; V = I * R; P = I * I * R }
  else if (isFinite(I0) && isFinite(P0)) { I = I0; P = P0; V = P / I; R = P / (I * I) }
  else if (isFinite(R0) && isFinite(P0)) { R = R0; P = P0; V = Math.sqrt(P * R); I = Math.sqrt(P / R) }
  else return null
  if (![V, I, R, P].every((n) => isFinite(n))) return null
  return { V, I, R, P }
}

export const OhmsLawCalculatorClient = makeCalculatorClient({
  slug: 'ohms-law-calculator',
  l10n: OhmsLawCalculatorL10n,
  inputs: [
    { key: 'voltage', label: 'Voltage', suffix: 'V', default: '9', placeholder: 'e.g. 9' },
    { key: 'current', label: 'Current', suffix: 'A', default: '', placeholder: 'e.g. 0.02' },
    { key: 'resistance', label: 'Resistance', suffix: 'Ω', default: '470', placeholder: 'e.g. 470' },
    { key: 'power', label: 'Power', suffix: 'W', default: '', placeholder: 'e.g. 0.5' },
  ],
  outputs: [
    { key: 'voltage', label: 'Voltage (V)' },
    { key: 'current', label: 'Current (I)', highlight: true },
    { key: 'resistance', label: 'Resistance (R)' },
    { key: 'power', label: 'Power (P)' },
  ],
  sample: { voltage: '12', current: '0.5', resistance: '', power: '' },
  presets: [
    { label: '9V battery + 470Ω', values: { voltage: '9', current: '', resistance: '470', power: '' } },
    { label: 'USB 5V + 220Ω', values: { voltage: '5', current: '', resistance: '220', power: '' } },
    { label: '120V, 60W bulb', values: { voltage: '120', current: '', resistance: '', power: '60' } },
    { label: 'Clear all', values: { voltage: '', current: '', resistance: '', power: '' } },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(OhmsLawCalculatorL10n, locale, k, fb)
    const err = (msg: string) => ({ voltage: '—', current: `⚠️ ${msg}`, resistance: '—', power: '—' })
    const sol = solveOhms(v)
    if (!sol) {
      const [V0, I0, R0, P0] = [v.voltage, v.current, v.resistance, v.power].map(parseOrEmpty)
      const filled = [V0, I0, R0, P0].filter((n) => isFinite(n)).length
      return err(
        filled === 2
          ? L('errDivZero', 'Division by zero — check the pair you entered')
          : L('errEnterTwo', 'Enter exactly two values — leave the other two empty'),
      )
    }
    return {
      voltage: `${fmtNum(sol.V, 2)} V`,
      current: fmtEng(sol.I, 'A'),
      resistance: fmtEng(sol.R, 'Ω'),
      power: fmtEng(sol.P, 'W'),
    }
  },
  chart: { kind: 'series', title: 'Current vs resistance' },
  series: (v) => {
    const sol = solveOhms(v)
    if (!sol || sol.V <= 0 || sol.R <= 0) return null
    // 7 个采样点:LineAreaChart 的 x 轴抽稀在移动端每 2 个索引取一档
    // (ceil(7/4)=2,7-1=6 恰被整除),4/7 个标签均匀分布不叠印;
    // 8 点时 6 与 7 相邻索引都被选中,窄屏上 "1.41 kΩ"/"1.88 kΩ" 会重叠
    const rs = [0.25, 0.5, 1, 1.5, 2, 3, 4].map((m) => sol.R * m)
    return {
      xLabels: rs.map((r) => fmtEng(r, 'Ω')),
      lines: [
        {
          key: 'current',
          label: 'Current (mA)',
          color: 'var(--chart-coral)',
          points: rs.map((r) => (sol.V / r) * 1000),
          area: true,
        },
      ],
      formatY: (n) => `${fmtNum(n, 1)} mA`,
    }
  },
  note: "⚡ Ohm's law is exact only for resistive loads: LEDs and motor inrush are not linear. Resistors carry ±5% tolerance and batteries sag under load — check tight designs against worst-case values.",
})
