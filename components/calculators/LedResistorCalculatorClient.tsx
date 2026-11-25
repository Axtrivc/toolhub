'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { LedResistorCalculatorL10n } from '@/lib/i18n/tools-l10n/led-resistor-calculator'
import { fmtEng } from './batch33Calculators.shared'

/**
 * 环图(BreakdownChart)功耗对的共前缀格式化:与 fmtEng 同款前缀选择,
 * 但小值侧按量级自适应加大小数位 —— fmtNum 对 |n| < 10^-digits 的非零值
 * 走科学计数法分支(lib/format.ts),而环图从显示串 parseNumeric 只取得
 * 尾数("1.0000e-4 W" 被读成 1.0),极小 Vf 下比例会完全失真。
 * 自适应位数保证两侧都以十进制小数显示(如 "2.13 W" / "0.000089 W"),
 * parseNumeric 读到的比例即真实功耗比。
 */
function fmtEngPair(a: number, b: number, unit: string): { a: string; b: string } {
  const ref = Math.max(Math.abs(a), Math.abs(b))
  if (!isFinite(ref) || ref === 0) return { a: `0 ${unit}`, b: `0 ${unit}` }
  let mult = 1
  let prefix = ''
  if (ref < 1e-6) { mult = 1e9; prefix = 'n' }
  else if (ref < 1e-3) { mult = 1e6; prefix = 'µ' }
  else if (ref < 1) { mult = 1e3; prefix = 'm' }
  else if (ref < 1e3) { mult = 1; prefix = '' }
  else if (ref < 1e6) { mult = 1e-3; prefix = 'k' }
  else if (ref < 1e9) { mult = 1e-6; prefix = 'M' }
  else { mult = 1e-9; prefix = 'G' }
  const sa = a * mult
  const sb = b * mult
  // 每侧独立定小数位:大值侧保持 2 位;小值侧加到 ≥3 位有效数字,
  // 保证以十进制小数显示(如 "2.13 W" / "0.000089 W")
  const digitsFor = (v: number): number => {
    const abs = Math.abs(v)
    return abs > 0 && abs < 0.01
      ? Math.min(12, Math.max(2, Math.ceil(-Math.log10(abs)) + 2))
      : 2
  }
  return { a: `${fmtNum(sa, digitsFor(sa))} ${prefix}${unit}`, b: `${fmtNum(sb, digitsFor(sb))} ${prefix}${unit}` }
}

// ── LED 限流电阻 ──

/** E12 标准系列基值(×10^n) */
const E12_BASE = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82]

/** 不小于 r 的最小 E12 值(向上取整,保证电流不超标);超出生成域返回 null */
function e12Ceil(r: number): number | null {
  if (!(r > 0) || !isFinite(r)) return null
  const decade = Math.floor(Math.log10(r))
  for (let d = decade - 1; d <= decade + 2; d++) {
    for (const base of E12_BASE) {
      const v = base * Math.pow(10, d - 1)
      if (v >= r) return v
    }
  }
  return null
}

export const LedResistorCalculatorClient = makeCalculatorClient({
  slug: 'led-resistor-calculator',
  l10n: LedResistorCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'supply', label: 'Supply voltage', suffix: 'V', default: '5', slider: { min: 1, max: 24, step: 0.5 } },
    { key: 'vf', label: 'LED forward voltage', suffix: 'V', default: '2.0', slider: { min: 1.2, max: 4, step: 0.1 } },
    { key: 'current', label: 'LED current', suffix: 'mA', default: '20', slider: { min: 2, max: 100, step: 1 } },
  ],
  outputs: [
    { key: 'resistor', label: 'Ideal resistor', highlight: true },
    { key: 'e12', label: 'Nearest E12 value (rounded up)' },
    { key: 'actualCurrent', label: 'Actual LED current with E12' },
    { key: 'resistorPower', label: 'Resistor power' },
    { key: 'ledPower', label: 'LED power' },
  ],
  sample: { supply: '5', vf: '2.0', current: '20' },
  presets: [
    { label: 'Red LED @ 5V', values: { supply: '5', vf: '2.0', current: '20' } },
    { label: 'White LED @ 5V', values: { supply: '5', vf: '3.2', current: '20' } },
    { label: 'Blue LED @ 3.3V', values: { supply: '3.3', vf: '3.0', current: '10' } },
    { label: '12V indicator', values: { supply: '12', vf: '2.1', current: '10' } },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(LedResistorCalculatorL10n, locale, k, fb)
    const err = (msg: string) => ({
      resistor: `⚠️ ${msg}`, e12: '—', actualCurrent: '—', resistorPower: '—', ledPower: '—',
    })
    const supply = toNumStrict(v.supply)
    const vf = toNumStrict(v.vf)
    const ma = toNumStrict(v.current)
    if (isNaN(supply) || isNaN(vf) || isNaN(ma) || supply <= 0 || vf <= 0 || ma <= 0) {
      return err(L('errPositive', 'All three inputs must be positive'))
    }
    if (supply <= vf) return err(L('errSupply', 'Supply voltage must exceed the LED forward voltage'))
    const amps = ma / 1000
    const ideal = (supply - vf) / amps
    const e12 = e12Ceil(ideal)
    const chosen = e12 ?? ideal
    const actual = (supply - vf) / chosen
    // 两项功耗经 fmtEngPair 共前缀 + 自适应小数位输出,保证环形图按
    // 显示串 parse 出的比例与真实功耗一致(见 fmtEngPair 注释)
    const pResistor = actual * actual * chosen
    const pLed = actual * vf
    const pw = fmtEngPair(pResistor, pLed, 'W')
    return {
      resistor: fmtEng(ideal, 'Ω'),
      e12: e12 != null ? `${fmtEng(e12, 'Ω')} (E12)` : '—',
      actualCurrent: `${fmtNum(actual * 1000, 2)} mA`,
      resistorPower: pw.a,
      ledPower: pw.b,
    }
  },
  chart: {
    title: 'Where the power goes',
    centerLabel: 'Total',
    slices: [
      { valueKey: 'resistorPower', label: 'Resistor', color: 'var(--chart-amber)' },
      { valueKey: 'ledPower', label: 'LED', color: 'var(--chart-teal)' },
    ],
  },
  note: '💡 Typical forward voltages: red/amber 1.8-2.2 V, green 2.0-2.4 V, blue/white 3.0-3.4 V. 20 mA is the classic indicator current; modern high-efficiency LEDs are bright enough at 2-5 mA. In series, add the forward voltages — and keep the total under the supply.',
})
