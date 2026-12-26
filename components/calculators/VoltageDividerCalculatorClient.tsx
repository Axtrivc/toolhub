'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { VoltageDividerCalculatorL10n } from '@/lib/i18n/tools-l10n/voltage-divider-calculator'
import { fmtEng } from './batch33Calculators.shared'

// ── 分压器:正解 Vout / 反解 R2 ──

/** 从输入推导 { vin, r1, r2 }(solve 模式反解出 r2);非法返回 null */
function dividerChain(values: Record<string, string>): { vin: number; r1: number; r2: number } | null {
  const vin = toNumStrict(values.vin)
  const r1 = toNumStrict(values.r1)
  if (isNaN(vin) || isNaN(r1) || vin <= 0 || r1 <= 0) return null
  if (values.mode === 'solve') {
    const target = toNumStrict(values.targetVout)
    if (isNaN(target) || target <= 0 || target >= vin) return null
    return { vin, r1, r2: (r1 * target) / (vin - target) }
  }
  const r2 = toNumStrict(values.r2)
  if (isNaN(r2) || r2 <= 0) return null
  return { vin, r1, r2 }
}

export const VoltageDividerCalculatorClient = makeCalculatorClient({
  slug: 'voltage-divider-calculator',
  l10n: VoltageDividerCalculatorL10n,
  urlState: true,
  inputs: [
    {
      key: 'mode', label: 'Mode', default: 'forward', options: [
        { label: 'Forward — find Vout', value: 'forward' },
        { label: 'Solve R2 for target Vout', value: 'solve' },
      ],
    },
    { key: 'vin', label: 'Input voltage (Vin)', suffix: 'V', default: '12', slider: { min: 1, max: 48, step: 0.5 } },
    { key: 'r1', label: 'Resistor R1', suffix: 'Ω', default: '10000', slider: { min: 100, max: 100000, step: 100 } },
    { key: 'r2', label: 'Resistor R2', suffix: 'Ω', default: '4700', visibleIf: (v) => v.mode !== 'solve', slider: { min: 100, max: 100000, step: 100 } },
    { key: 'targetVout', label: 'Target Vout', suffix: 'V', default: '3.3', visibleIf: (v) => v.mode === 'solve', slider: { min: 0.5, max: 24, step: 0.1 } },
  ],
  outputs: [
    { key: 'vout', label: 'Output voltage (Vout)', highlight: true },
    { key: 'r2Solved', label: 'R2 needed (solve mode)' },
    { key: 'current', label: 'Divider current' },
    { key: 'p1', label: 'Power in R1' },
    { key: 'p2', label: 'Power in R2' },
  ],
  sample: { mode: 'forward', vin: '12', r1: '10000', r2: '4700', targetVout: '3.3' },
  presets: [
    { label: '12V → 3.3V (solve)', values: { mode: 'solve', vin: '12', r1: '10000', targetVout: '3.3' } },
    { label: '5V → 3.3V logic', values: { mode: 'forward', vin: '5', r1: '1800', r2: '3300' } },
    { label: 'Battery monitor 100k/10k', values: { mode: 'forward', vin: '12', r1: '100000', r2: '10000' } },
    { label: '9V midpoint', values: { mode: 'forward', vin: '9', r1: '10000', r2: '10000' } },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(VoltageDividerCalculatorL10n, locale, k, fb)
    const err = (msg: string) => ({ vout: `⚠️ ${msg}`, r2Solved: '—', current: '—', p1: '—', p2: '—' })
    if (v.mode === 'solve') {
      const vin = toNumStrict(v.vin)
      const r1 = toNumStrict(v.r1)
      const target = toNumStrict(v.targetVout)
      if (isNaN(vin) || isNaN(r1) || isNaN(target) || vin <= 0 || r1 <= 0 || target <= 0) {
        return err(L('errPositive', 'Voltage and resistance must be positive'))
      }
      if (target >= vin) return err(L('errVout', 'Target Vout must be smaller than Vin'))
      const r2 = (r1 * target) / (vin - target)
      const i = vin / (r1 + r2)
      return {
        vout: `${fmtNum(target, 2)} V`,
        r2Solved: fmtEng(r2, 'Ω'),
        current: fmtEng(i, 'A'),
        p1: fmtEng(i * i * r1, 'W'),
        p2: fmtEng(i * i * r2, 'W'),
      }
    }
    const vin = toNumStrict(v.vin)
    const r1 = toNumStrict(v.r1)
    const r2 = toNumStrict(v.r2)
    if (isNaN(vin) || isNaN(r1) || isNaN(r2) || vin <= 0 || r1 <= 0 || r2 <= 0) {
      return err(L('errPositive', 'Voltage and resistance must be positive'))
    }
    const vout = (vin * r2) / (r1 + r2)
    const i = vin / (r1 + r2)
    return {
      vout: `${fmtNum(vout, 2)} V`,
      r2Solved: '—',
      current: fmtEng(i, 'A'),
      p1: fmtEng(i * i * r1, 'W'),
      p2: fmtEng(i * i * r2, 'W'),
    }
  },
  chart: { kind: 'series', title: 'Vout vs R2' },
  series: (v) => {
    const chain = dividerChain(v)
    if (!chain) return null
    const { vin, r1, r2 } = chain
    // 7 个采样点:同 OhmsLaw —— 移动端抽稀 ceil(7/4)=2 且 6 可被整除,
    // 标签 0.25/1/2/4 倍均匀分布;9 点时 6 与 8 两档在窄屏重叠
    const rs = [0.1, 0.5, 1, 1.5, 2, 3, 4].map((m) => r2 * m)
    return {
      xLabels: rs.map((r) => fmtEng(r, 'Ω')),
      lines: [
        {
          key: 'vout',
          label: 'Vout',
          color: 'var(--chart-coral)',
          points: rs.map((r) => (vin * r) / (r1 + r)),
          area: true,
        },
      ],
      formatY: (n) => `${fmtNum(n, 2)} V`,
    }
  },
  note: '⚖️ A divider only works into a high-impedance load: anything in parallel with R2 pulls Vout down. Keep divider current ≥ 10× load current; high-value chains (100k+10k) idle around 0.1 mA, ideal on battery.',
})
