'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNumStrict } from '@/lib/format'
import { rothIraCalculatorL10n } from '@/lib/i18n/tools-l10n/roth-ira-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'roth-ira-calculator': rothIraCalculatorL10n })

// ───────────────────────────────────────────
// Roth vs. Traditional IRA Calculator(Roth IRA 计算器)
// ───────────────────────────────────────────
export const RothIraCalculatorClient = makeCalculatorClient({
  slug: 'roth-ira-calculator',
  l10n: rothIraCalculatorL10n,
  urlState: true,
  allowCompare: true,
  presets: [
    { label: 'Young saver (24% → 12%)', values: { age: '30', retireAge: '65', contribution: '7500', currentTax: '24', retireTax: '12', returnRate: '7' } },
    { label: 'Peak earner (32% → 22%)', values: { age: '40', retireAge: '67', contribution: '7500', currentTax: '32', retireTax: '22', returnRate: '7' } },
    { label: 'Early start (22% → 22%)', values: { age: '25', retireAge: '65', contribution: '7500', currentTax: '22', retireTax: '22', returnRate: '7' } },
  ],
  inputs: [
    { key: 'age', label: 'Current age', default: '30', slider: { min: 18, max: 80, step: 1 } },
    { key: 'retireAge', label: 'Retirement age', default: '65', slider: { min: 40, max: 80, step: 1 } },
    { key: 'contribution', label: 'Annual contribution', suffix: '$', default: '7500', slider: { min: 0, max: 30000, step: 500 } },
    { key: 'currentTax', label: 'Tax rate today', suffix: '%', default: '24', slider: { min: 0, max: 50, step: 1 } },
    { key: 'retireTax', label: 'Tax rate in retirement', suffix: '%', default: '12', slider: { min: 0, max: 50, step: 1 } },
    { key: 'returnRate', label: 'Expected annual return', suffix: '%', default: '7', slider: { min: 0, max: 15, step: 0.5 } },
  ],
  outputs: [
    { key: 'verdict', label: 'Recommendation', highlight: true },
    { key: 'rothNet', label: 'Roth IRA after-tax value', highlight: false },
    { key: 'tradNet', label: 'Traditional IRA after-tax value' },
    { key: 'rothBalance', label: 'Roth account balance', sublabel: 'Withdrawals 100% tax-free' },
    { key: 'tradBalance', label: 'Traditional account balance', sublabel: 'Fully taxed at withdrawal' },
    { key: 'taxOwed', label: 'Tax bill at withdrawal (Trad.)' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('roth-ira-calculator', locale, key, fb)
    const age = toNumStrict(v.age)
    const retireAge = toNumStrict(v.retireAge)
    const contrib = toNumStrict(v.contribution)
    const curTax = toNumStrict(v.currentTax)
    const retTax = toNumStrict(v.retireTax)
    const r = toNumStrict(v.returnRate)
    if ([age, retireAge, contrib, curTax, retTax, r].some((n) => Number.isNaN(n))) {
      return {
        verdict: `⚠️ ${T('errInvalid', 'Fill in every field with valid numbers')}`,
        rothNet: '—', tradNet: '—', rothBalance: '—', tradBalance: '—', taxOwed: '—',
      }
    }
    if (retireAge <= age) {
      return {
        verdict: `⚠️ ${T('errAge', 'Retirement age must be greater than your current age')}`,
        rothNet: '—', tradNet: '—', rothBalance: '—', tradBalance: '—', taxOwed: '—',
      }
    }
    if (contrib < 0 || curTax < 0 || curTax > 60 || retTax < 0 || retTax > 60 || r < 0 || r > 30) {
      return {
        verdict: `⚠️ ${T('errRange', 'Contribution and tax rates look unrealistic — check the inputs')}`,
        rothNet: '—', tradNet: '—', rothBalance: '—', tradBalance: '—', taxOwed: '—',
      }
    }
    const years = Math.round(retireAge - age)
    const rate = r / 100
    // 年金终值:年初供款按年复利(r=0 时退化为线性)
    const fv = (c: number) =>
      rate === 0 ? c * years : c * ((Math.pow(1 + rate, years) - 1) / rate)
    // Traditional:税前全额入账,提取时按退休税率纳税
    const tradBalance = fv(contrib)
    const taxOwed = tradBalance * (retTax / 100)
    const tradNet = tradBalance - taxOwed
    // Roth:今天先缴税,剩下的入账,提取免税
    const rothBalance = fv(contrib * (1 - curTax / 100))
    const rothNet = rothBalance
    const diff = rothNet - tradNet
    const diffAbs = Math.abs(diff)
    const verdict =
      Math.abs(diff) < 1
        ? `⚖️ ${T('tie', 'A tax-rate tie — pick by flexibility (Roth) or deduction (Trad.)')}`
        : diff > 0
          ? `✅ ${T('rothWins', 'Roth IRA is estimated to leave you') } ${fmtUSD(diffAbs, 0)} ${T('more', 'more after tax')}`
          : `✅ ${T('tradWins', 'Traditional IRA is estimated to leave you')} ${fmtUSD(diffAbs, 0)} ${T('more', 'more after tax')}`
    return {
      verdict,
      rothNet: fmtUSD(rothNet, 0),
      tradNet: fmtUSD(tradNet, 0),
      rothBalance: fmtUSD(rothBalance, 0),
      tradBalance: fmtUSD(tradBalance, 0),
      taxOwed: fmtUSD(taxOwed, 0),
    }
  },
  chart: { kind: 'series', title: 'Roth vs Traditional Balance Growth' },
  // 两条余额曲线:Roth(税后供款复利)vs Traditional(税前供款复利)
  series: (v) => {
    const age = toNumStrict(v.age)
    const retireAge = toNumStrict(v.retireAge)
    const contrib = toNumStrict(v.contribution)
    const curTax = toNumStrict(v.currentTax)
    const r = toNumStrict(v.returnRate)
    if ([age, retireAge, contrib, curTax, r].some((n) => Number.isNaN(n))) return null
    const years = Math.round(retireAge - age)
    if (years <= 0 || years > 60) return null
    const rate = r / 100
    const fvAt = (c: number, t: number) =>
      rate === 0 ? c * t : c * ((Math.pow(1 + rate, t) - 1) / rate)
    const xLabels: string[] = []
    const roth: number[] = []
    const trad: number[] = []
    for (let t = 0; t <= years; t++) {
      xLabels.push(t === 0 ? 'Start' : `Yr ${t}`)
      trad.push(fvAt(contrib, t))
      roth.push(fvAt(contrib * (1 - curTax / 100), t))
    }
    return {
      xLabels,
      lines: [
        { key: 'trad', label: 'Traditional balance (pre-tax)', color: 'var(--chart-coral)', points: trad },
        { key: 'roth', label: 'Roth balance (after-tax in)', color: 'var(--chart-teal)', points: roth, area: true },
      ],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
  note: '💡 The IRA limit is $7,500 in both 2026 and 2027 ($8,600 if 50+). Roth eligibility starts phasing out at $158,000 single / $250,000 joint MAGI in 2027 ($153,000 / $242,000 in 2026). Roth vs Traditional is only about tax timing: same limit, same growth — the winner is decided by your tax rate today vs. retirement.',
})
