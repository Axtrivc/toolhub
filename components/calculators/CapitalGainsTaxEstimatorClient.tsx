'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum } from '@/lib/format'
import { capitalGainsTaxEstimatorL10n } from '@/lib/i18n/tools-l10n/capital-gains-tax-estimator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'capital-gains-tax-estimator': capitalGainsTaxEstimatorL10n })

export const CapitalGainsTaxEstimatorClient = makeCalculatorClient({
  slug: 'capital-gains-tax-estimator',
  l10n: capitalGainsTaxEstimatorL10n,
  urlState: true,
  inputs: [
    { key: 'purchase', label: 'Purchase price', suffix: '$', default: '10000', slider: { min: 0, max: 100000, step: 1000 } },
    { key: 'sale', label: 'Sale price', suffix: '$', default: '15000', slider: { min: 0, max: 200000, step: 1000 } },
    { key: 'years', label: 'Years held', default: '2', slider: { min: 0, max: 30, step: 1 } },
    { key: 'taxableIncome', label: 'Taxable income', suffix: '$', default: '80000', slider: { min: 0, max: 500000, step: 5000 } },
    { key: 'filing', label: 'Filing status', default: 'single', options: [
      { label: 'Single', value: 'single' },
      { label: 'Married, filing jointly', value: 'married' },
    ]},
  ],
  outputs: [
    { key: 'gain', label: 'Capital gain' },
    { key: 'rate', label: 'Tax rate', sublabel: 'Blended across bracket shares' },
    { key: 'tax', label: 'Estimated tax owed', highlight: true },
  ],
  compute: (v, locale) => {
    const gain = toNum(v.sale) - toNum(v.purchase)
    const years = toNum(v.years)
    const income = toNum(v.taxableIncome)
    const married = v.filing === 'married'
    const posGain = Math.max(0, gain)
    // 长期持有(>1年)按 0/15/20% 优惠税率,判档基数 = 应税收入 + 收益本身
    // (收益"堆叠"在普通收入之上;2026 年阈值,IRS Rev. Proc. 2025-32)
    const zeroMax = married ? 98900 : 49450
    const fifteenMax = married ? 613700 : 545500
    // 短期(<1年)按普通收入边际档征税,落点同样按 收入+收益 计算(2026)
    const ordinaryBrackets = married
      ? [[0, 0.10], [24800, 0.12], [100800, 0.22], [211400, 0.24], [403550, 0.32], [512450, 0.35], [768700, 0.37]]
      : [[0, 0.10], [12400, 0.12], [50400, 0.22], [105700, 0.24], [201775, 0.32], [256225, 0.35], [640600, 0.37]]
    const isLong = years > 1
    const label = isLong
      ? tui('capital-gains-tax-estimator', locale, 'longTerm', 'Long-term ')
      : tui('capital-gains-tax-estimator', locale, 'shortTerm', 'Short-term ')
    let tax = 0
    let rateDetail: string
    if (isLong) {
      // 0% 档剩余额度 = 阈值 − 收入;超出部分依次进 15% / 20% 档
      const zeroPortion = Math.min(posGain, Math.max(0, zeroMax - income))
      const fifteenPortion = Math.min(posGain - zeroPortion, Math.max(0, fifteenMax - Math.max(income, zeroMax)))
      const twentyPortion = posGain - zeroPortion - fifteenPortion
      const parts: string[] = []
      if (zeroPortion > 0) parts.push(`0% × ${fmtUSD(zeroPortion, 0)}`)
      if (fifteenPortion > 0) parts.push(`15% × ${fmtUSD(fifteenPortion, 0)}`)
      if (twentyPortion > 0) parts.push(`20% × ${fmtUSD(twentyPortion, 0)}`)
      if (parts.length === 0) parts.push('0%')
      tax = fifteenPortion * 0.15 + twentyPortion * 0.2
      rateDetail = parts.join(' + ')
    } else {
      // 短期利得是普通收入,与工资一样逐档累进填充(从收入落点档开始),
      // 不能整笔按最高触及档一刀切——大额收益会被显著高估税额
      const parts: string[] = []
      for (let i = 0; i < ordinaryBrackets.length; i++) {
        const lo = ordinaryBrackets[i][0] as number
        const rate = ordinaryBrackets[i][1] as number
        const hi = i + 1 < ordinaryBrackets.length ? (ordinaryBrackets[i + 1][0] as number) : Infinity
        // 该档内属于「收入+收益」堆叠后落在 [lo, hi) 的部分
        const portion = Math.min(income + posGain, hi) - Math.max(income, lo)
        if (portion > 0 && posGain > 0) {
          tax += portion * rate
          parts.push(`${fmtNum(rate * 100, 0)}% × ${fmtUSD(Math.min(portion, posGain), 0)}`)
        }
      }
      if (parts.length === 0) parts.push('0%')
      rateDetail = parts.join(' + ')
    }
    return {
      gain: fmtUSD(gain),
      rate: `${label.trim()} ${rateDetail}`,
      tax: fmtUSD(tax),
    }
  },
  chart: { kind: 'compare', title: 'Where the sale money goes' },
  compare: (v) => {
    const purchase = toNum(v.purchase), sale = toNum(v.sale)
    const gain = Math.max(0, sale - purchase)
    if (!(purchase >= 0) || !(sale >= 0) || sale < purchase) return null
    // 与 compute 相同口径的税额估算(长期逐档/短期堆叠)
    const income = toNum(v.taxableIncome)
    const married = v.filing === 'married'
    const isLong = toNum(v.years) > 1
    let tax = 0
    if (isLong) {
      const zeroMax = married ? 98900 : 49450
      const fifteenMax = married ? 613700 : 545500
      const zeroPortion = Math.min(gain, Math.max(0, zeroMax - income))
      const fifteenPortion = Math.min(gain - zeroPortion, Math.max(0, fifteenMax - Math.max(income, zeroMax)))
      const twentyPortion = gain - zeroPortion - fifteenPortion
      tax = fifteenPortion * 0.15 + twentyPortion * 0.2
    } else {
      const brackets = married
        ? [[0, 0.10], [24800, 0.12], [100800, 0.22], [211400, 0.24], [403550, 0.32], [512450, 0.35], [768700, 0.37]]
        : [[0, 0.10], [12400, 0.12], [50400, 0.22], [105700, 0.24], [201775, 0.32], [256225, 0.35], [640600, 0.37]]
      for (let i = 0; i < brackets.length; i++) {
        const lo = brackets[i][0] as number
        const rate = brackets[i][1] as number
        const hi = i + 1 < brackets.length ? (brackets[i + 1][0] as number) : Infinity
        const portion = Math.min(income + gain, hi) - Math.max(income, lo)
        if (portion > 0 && gain > 0) tax += portion * rate
      }
    }
    tax = Math.min(Math.max(0, tax), gain)
    return {
      rows: [
        { label: 'Sale proceeds', segments: [
          { label: 'Purchase price back', value: purchase, color: 'var(--chart-coral)' },
          { label: 'Net gain after tax', value: gain - tax, color: 'var(--chart-teal)' },
          { label: 'Tax owed', value: tax, color: 'var(--chart-ink)' },
        ] },
      ],
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  note: '📈 US capital gains: held more than 1 year = long-term (0/15/20% by 2026 taxable income). Held 1 year or less = short-term (ordinary income rate). Gains stack on top of ordinary income for bracket purposes (long-term brackets and the short-term marginal rate are based on income plus gain). Simplified — excludes NIIT and state tax.',
})
