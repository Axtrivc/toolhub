'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { OvertimeCalculatorL10n } from '@/lib/i18n/tools-l10n/overtime-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'overtime-calculator': OvertimeCalculatorL10n })

// ── 加班费计算器 ──
export const OvertimeCalculatorClient = makeCalculatorClient({
  slug: 'overtime-calculator',
  l10n: OvertimeCalculatorL10n,
  inputs: [
    { key: 'base', label: 'Hourly rate', suffix: '$', default: '25', slider: { min: 5, max: 150, step: 0.5 } },
    { key: 'regularHours', label: 'Regular hours/week', suffix: 'h', default: '40', slider: { min: 0, max: 60, step: 1 } },
    { key: 'otMultiplier', label: 'OT multiplier', default: '1.5', options: [
      { label: 'Time-and-a-half (×1.5)', value: '1.5' },
      { label: 'Double time (×2)', value: '2' },
      // 不设 "custom" 档:下方并无自定义倍率输入框,选了只会静默落回 ×1.5
    ]},
    { key: 'otHours', label: 'Overtime hours/week', suffix: 'h', default: '8', slider: { min: 0, max: 40, step: 0.5 } },
  ],
  outputs: [
    { key: 'regularPay', label: 'Regular pay' },
    { key: 'otPay', label: 'Overtime pay' },
    { key: 'totalWeekly', label: 'Total weekly pay', highlight: true },
    { key: 'otRate', label: 'Effective OT rate' },
  ],
  compute: (v, locale) => {
    const rate = toNumStrict(v.base)
    const regH = toNum(v.regularHours)
    const otH = toNum(v.otHours)
    const mult = toNum(v.otMultiplier)
    // 错误串落在 highlight 输出(totalWeekly)上,工厂才会渲染红卡错误态
    if (isNaN(rate) || rate < 0) {
      return { regularPay: '—', otPay: '—', totalWeekly: `⚠️ ${tui('overtime-calculator', locale, 'errInvalidRate', 'Enter a valid hourly rate')}`, otRate: '—' }
    }
    if (regH < 0 || otH < 0) {
      return { regularPay: '—', otPay: '—', totalWeekly: `⚠️ ${tui('overtime-calculator', locale, 'errNonNegative', 'Values cannot be negative')}`, otRate: '—' }
    }
    const regPay = rate * regH
    const otRateV = rate * mult
    return {
      regularPay: fmtUSD(regPay),
      otPay: fmtUSD(otRateV * otH),
      totalWeekly: fmtUSD(regPay + otRateV * otH),
      otRate: `${fmtUSD(otRateV)} (×${mult})`,
    }
  },
  chart: {
    title: 'Weekly pay breakdown',
    slices: [
      { valueKey: 'regularPay', label: 'Regular pay', color: 'var(--chart-coral)' },
      { valueKey: 'otPay', label: 'Overtime pay', color: 'var(--chart-teal)' },
    ],
    centerLabel: 'Total weekly',
  },
  note: '💼 US federal law (FLSA) requires ×1.5 past 40 h/week for non-exempt employees; some states mandate daily overtime, while holiday double time typically comes from union contracts or employer policies. Salaried non-exempt workers use regular rate ÷ 40.',
})
