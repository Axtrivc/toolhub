'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { annuityCalculatorL10n } from '@/lib/i18n/tools-l10n/annuity-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'annuity-calculator': annuityCalculatorL10n })

export const AnnuityCalculatorClient = makeCalculatorClient({
  slug: 'annuity-calculator',
  l10n: annuityCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'principal', label: 'Initial principal', suffix: '$', default: '100000' },
    { key: 'rate', label: 'Annual return', suffix: '%', default: '5', slider: { min: 0, max: 12, step: 0.1 } },
    { key: 'years', label: 'Payout period', suffix: 'years', default: '20', slider: { min: 1, max: 40, step: 1 } },
  ],
  outputs: [
    { key: 'annual', label: 'Annual payout', highlight: true },
    { key: 'monthly', label: 'Monthly payout' },
    { key: 'total', label: 'Total payouts' },
  ],
  compute: (v, locale) => {
    const p = toNum(v.principal)
    const r = toNum(v.rate) / 100
    const n = toNum(v.years)
    if (n <= 0) return { annual: `⚠️ ${tui('annuity-calculator', locale, 'errYears', 'Enter years greater than 0')}`, monthly: '—', total: '—' }
    // 负利率会让分母 1−(1+r)^−n 变负,输出看似正常的荒谬年金;本金/利率必须非负
    if (p < 0 || r < 0) return { annual: `⚠️ ${tui('annuity-calculator', locale, 'errNonNegative', 'Principal and rate cannot be negative')}`, monthly: '—', total: '—' }
    // 年金现值公式反推每年支付
    const annual = r === 0 ? p / n : (p * r) / (1 - Math.pow(1 + r, -n))
    return {
      annual: fmtUSD(annual),
      monthly: fmtUSD(annual / 12),
      total: fmtUSD(annual * n),
    }
  },
  note: '🏦 Annuity: how much you can withdraw yearly so the money lasts exactly N years. Common for retirement planning.',
  chart: { kind: 'series', title: 'Balance While Withdrawing' },
  // 支取期余额曲线:按年金公式逐年取款,余额应恰好在期末归零
  series: (v) => {
    const p = toNum(v.principal)
    const r = toNum(v.rate) / 100
    const n = Math.round(toNum(v.years))
    if (!(p > 0) || r < 0 || n <= 0 || n > 60) return null
    const annual = r === 0 ? p / n : (p * r) / (1 - Math.pow(1 + r, -n))
    const balance: number[] = []
    const xLabels: string[] = []
    let bal = p
    for (let y = 0; y <= n; y++) {
      if (y > 0) bal = bal * (1 + r) - annual
      balance.push(Math.max(0, bal))
      xLabels.push(`Y${y}`)
    }
    return {
      xLabels,
      lines: [{ key: 'balance', label: 'Remaining balance', color: 'var(--chart-coral)', points: balance, area: true }],
      formatY: (n2) => fmtUSD(n2, 0),
    }
  },
})
