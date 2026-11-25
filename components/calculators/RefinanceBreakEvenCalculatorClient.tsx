'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum, toNumStrict } from '@/lib/format'
import { RefinanceBreakEvenCalculatorL10n } from '@/lib/i18n/tools-l10n/refinance-break-even-calculator'
import { amortPayment } from './batch21Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'refinance-break-even-calculator': RefinanceBreakEvenCalculatorL10n })

// ───────────────────────────────────────────
// Refinance Break-Even Calculator(再融资回本)
// ───────────────────────────────────────────
export const RefinanceBreakEvenCalculatorClient = makeCalculatorClient({
  slug: 'refinance-break-even-calculator',
  l10n: RefinanceBreakEvenCalculatorL10n,
  urlState: true,
  allowCompare: true,
  inputs: [
    { key: 'balance', label: 'Current loan balance', suffix: '$', default: '320000', slider: { min: 50000, max: 1000000, step: 5000 } },
    { key: 'oldRate', label: 'Current interest rate', suffix: '%', default: '7.0', slider: { min: 2, max: 15, step: 0.05 } },
    { key: 'remainingYears', label: 'Years remaining', suffix: 'yr', default: '27', slider: { min: 1, max: 30, step: 1 } },
    { key: 'newRate', label: 'New interest rate', suffix: '%', default: '5.9', slider: { min: 2, max: 15, step: 0.05 } },
    { key: 'newTerm', label: 'New loan term', default: '30', options: [
      { label: '15 years', value: '15' },
      { label: '20 years', value: '20' },
      { label: '30 years', value: '30' },
    ]},
    { key: 'costs', label: 'Refinance closing costs', suffix: '$', default: '4800', slider: { min: 0, max: 20000, step: 100 } },
  ],
  outputs: [
    { key: 'monthlySavings', label: 'Monthly savings', highlight: true },
    { key: 'breakEven', label: 'Break-even point' },
    { key: 'oldPayment', label: 'Current payment' },
    { key: 'newPayment', label: 'New payment' },
    { key: 'interestDelta', label: 'Interest change over full term' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('refinance-break-even-calculator', locale, key, fb)
    const balance = toNumStrict(v.balance)
    const oldRate = toNum(v.oldRate)
    const remYears = toNum(v.remainingYears)
    const newRate = toNum(v.newRate)
    const newTerm = toNum(v.newTerm)
    const costs = toNum(v.costs)
    if (!(balance > 0) || !(oldRate >= 0) || !(remYears > 0) || !(newRate >= 0) || !(newTerm > 0) || costs < 0) {
      return {
        monthlySavings: `⚠️ ${T('errInvalid', 'Enter a positive balance and term, non-negative rates and costs')}`,
        breakEven: '—', oldPayment: '—', newPayment: '—', interestDelta: '—',
      }
    }
    const n1 = Math.round(remYears) * 12
    const n2 = Math.round(newTerm) * 12
    const m1 = amortPayment(balance, oldRate, n1)
    const m2 = amortPayment(balance, newRate, n2)
    const savings = m1 - m2
    if (savings <= 0) {
      return {
        monthlySavings: `⚠️ ${T('errNoSavings', 'The new payment is not lower — nothing to break even on')}`,
        breakEven: '—', oldPayment: fmtUSD(m1, 2), newPayment: fmtUSD(m2, 2), interestDelta: '—',
      }
    }
    const be = costs / savings
    // 展示口径:回本不足 1 个月时换算成"天";极小值(< 0.1 天)直接给文字结论。
    // fmtNum 对 abs<10^-digits 的非零值走科学计数法(format.ts),消费金融工具
    // 不该出现 "1.1552e-3 months" 这类原生指数记号 —— 数值本身无误,纯展示问题。
    // 同理,年括注仅在 ≥0.1 yr(be≥1.2 个月)时显示,否则 yrs 也会掉进指数分支。
    const beDays = be * 30.4375
    const beYr = be / 12
    const breakEvenText =
      be >= 1
        ? beYr >= 0.1
          ? `${fmtNum(be, 1)} ${T('monthsWord', 'months')} (${fmtNum(beYr, 1)} ${T('yearsWord', 'yr')})`
          : `${fmtNum(be, 1)} ${T('monthsWord', 'months')}`
        : beDays >= 0.1
          ? `${fmtNum(beDays, 1)} ${T('daysWord', 'days')}`
          : T('underOneDay', 'less than 1 day')
    const ti1 = m1 * n1 - balance
    const ti2 = m2 * n2 - balance
    const delta = ti2 - ti1
    return {
      monthlySavings: fmtUSD(savings, 2),
      breakEven: breakEvenText,
      oldPayment: fmtUSD(m1, 2),
      newPayment: fmtUSD(m2, 2),
      interestDelta: `${delta > 0 ? '+' : '−'}${fmtUSD(Math.abs(delta), 0)} ${delta > 0 ? T('moreInterest', 'more interest') : T('lessInterest', 'less interest')}`,
    }
  },
  presets: [
    { label: 'Rate drop 1.1 pt', values: { balance: '320000', oldRate: '7', remainingYears: '27', newRate: '5.9', newTerm: '30', costs: '4800' } },
    { label: 'Small drop 0.5 pt', values: { balance: '320000', oldRate: '7', remainingYears: '27', newRate: '6.5', newTerm: '30', costs: '4800' } },
    // 预设必须落在本工具的有效解空间里:月供口径下"缩短期限"必然抬高月供,
    // 会直接触发 errNoSavings 错误卡 —— 换成大余额场景(降息 1 点、费用随余额上调)
    { label: 'Jumbo $650k, 1 pt drop', values: { balance: '650000', oldRate: '6.9', remainingYears: '27', newRate: '5.9', newTerm: '30', costs: '8600' } },
  ],
  chart: { kind: 'series', title: 'Cumulative savings minus closing costs' },
  series: (v) => {
    const balance = toNumStrict(v.balance)
    const oldRate = toNum(v.oldRate), remYears = toNum(v.remainingYears)
    const newRate = toNum(v.newRate), newTerm = toNum(v.newTerm), costs = toNum(v.costs)
    if (!(balance > 0) || !(remYears > 0) || !(newTerm > 0)) return null
    const m1 = amortPayment(balance, oldRate, Math.round(remYears) * 12)
    const m2 = amortPayment(balance, newRate, Math.round(newTerm) * 12)
    const savings = m1 - m2
    if (savings <= 0) return null
    // 6 个月等距取样:x 轴等间距 = 时间等间距,回本穿越点的位置与斜率不失真
    const marks = [0, 6, 12, 18, 24, 30, 36, 42, 48, 54, 60]
    return {
      xLabels: marks.map((m) => `${m}m`),
      lines: [
        { key: 'net', label: 'Net position', color: 'var(--chart-teal)', points: marks.map((m) => savings * m - costs), area: true },
        { key: 'zero', label: 'Break-even', color: 'var(--chart-ink)', points: marks.map(() => 0), dashed: true },
      ],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
  note: '💡 Break-even = closing costs ÷ monthly savings. The classic rule: refinance if you will keep the loan past break-even. Watch the interest-change line — stretching 27 remaining years back into a new 30-year term lowers the payment but can raise total interest paid.',
})
