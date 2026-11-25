'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { tui } from '@/lib/i18n/tool-l10n-accessors/calculators/batch25Calculators'
import { GymCostPerVisitCalculatorL10n } from '@/lib/i18n/tools-l10n/gym-cost-per-visit-calculator'

// ───────────────────────────────────────────
// Cost Per Visit Calculator(健身房值不值)
// perVisit = 周期月均费用 / 月实际次数;breakEven = 月均费 / 单次散客价。
// ───────────────────────────────────────────
export const GymCostPerVisitCalculatorClient = makeCalculatorClient({
  slug: 'gym-cost-per-visit-calculator',
  l10n: GymCostPerVisitCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'fee', label: 'Membership fee', suffix: '$', default: '45', slider: { min: 0, max: 300, step: 1 } },
    { key: 'cycle', label: 'Billing cycle', default: 'monthly', options: [
      { label: 'Monthly', value: 'monthly' },
      { label: 'Annual (prepay)', value: 'yearly' },
    ]},
    { key: 'visits', label: 'Visits per month (be honest)', default: '8', slider: { min: 0, max: 40, step: 1 } },
    { key: 'dropIn', label: 'Drop-in price per visit', suffix: '$', default: '15', slider: { min: 0, max: 50, step: 0.5 } },
  ],
  presets: [
    // 覆盖真实月费带:平价连锁($15)、中端商业健身房($45)、精品团课工作室($185)、年卡预付
    { label: 'Budget chain ($15/mo)', values: { fee: '15', cycle: 'monthly' } },
    { label: 'Mid-tier gym ($45/mo)', values: { fee: '45', cycle: 'monthly' } },
    { label: 'Boutique studio ($185/mo)', values: { fee: '185', cycle: 'monthly' } },
    { label: 'Annual prepay ($420/yr)', values: { fee: '420', cycle: 'yearly' } },
  ],
  outputs: [
    { key: 'perMonth', label: 'Effective cost per month' },
    { key: 'costPerVisit', label: 'Cost per visit', highlight: true },
    { key: 'breakEven', label: 'Break-even visits' },
    { key: 'monthlySwing', label: 'vs paying per visit' },
    { key: 'yearlyCost', label: 'Cost per year' },
    { key: 'verdict', label: 'Verdict' },
  ],
  compute: (v, locale) => {
    const fee = toNumStrict(v.fee)
    const visits = toNum(v.visits)
    const drop = toNum(v.dropIn)
    const S = 'gym-cost-per-visit-calculator'
    if (isNaN(fee) || fee < 0) {
      return { perMonth: '—', costPerVisit: `⚠️ ${tui(S, locale, 'errFee', 'Enter a valid membership fee')}`, breakEven: '—', monthlySwing: '—', yearlyCost: '—', verdict: '—' }
    }
    if (visits < 0 || drop < 0 || isNaN(visits) || isNaN(drop)) {
      return { perMonth: '—', costPerVisit: `⚠️ ${tui(S, locale, 'errNonNegative', 'Visits and drop-in price cannot be negative')}`, breakEven: '—', monthlySwing: '—', yearlyCost: '—', verdict: '—' }
    }
    const perMonth = v.cycle === 'yearly' ? fee / 12 : fee
    const savings = visits * drop - perMonth
    // verdict 是 ResultCard 的 value(text-2xl 粗体,375px 不折行换行会占 4 行),
    // 只留短判语;"为什么"由上方 monthlySwing 卡与 note 承担
    let verdictKey: string
    let verdictFb: string
    if (visits < 1) {
      verdictKey = 'verdict.zero'
      verdictFb = 'Zero visits'
    } else if (drop <= 0) {
      verdictKey = 'verdict.member'
      verdictFb = 'Membership it is'
    } else if (savings > perMonth * 0.05) {
      verdictKey = 'verdict.worth'
      verdictFb = 'Worth it'
    } else if (savings < -perMonth * 0.05) {
      verdictKey = 'verdict.dropIn'
      verdictFb = 'Not worth it'
    } else {
      verdictKey = 'verdict.border'
      verdictFb = 'Roughly a wash'
    }
    return {
      perMonth: fmtUSD(perMonth),
      costPerVisit: visits >= 1 ? fmtUSD(perMonth / visits) : '—',
      breakEven: drop > 0 ? `${fmtNum(perMonth / drop, 1)} ${tui(S, locale, 'unit.visitsMo', 'visits/mo')}` : '—',
      monthlySwing: drop > 0 ? `${savings >= 0 ? '+' : '−'}${fmtUSD(Math.abs(savings))}` : '—',
      yearlyCost: fmtUSD(perMonth * 12),
      verdict: tui(S, locale, verdictKey, verdictFb),
    }
  },
  chart: { kind: 'compare', title: 'Membership vs paying per visit' },
  compare: (v) => {
    const fee = toNum(v.fee)
    const visits = toNum(v.visits)
    const drop = toNum(v.dropIn)
    if (!(fee >= 0) || visits < 0 || !(drop >= 0)) return null
    const perMonth = v.cycle === 'yearly' ? fee / 12 : fee
    return {
      rows: [
        { label: 'With membership', segments: [{ label: 'Monthly cost', value: perMonth, color: 'var(--chart-coral)' }] },
        { label: 'Paying per visit', segments: [{ label: 'Monthly cost', value: visits * drop, color: 'var(--chart-amber)' }] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '🏋️ Surveys keep finding the average member goes about four times a month — below nearly every break-even point. Annual prepay is usually 15-25% cheaper than 12 monthly payments, but only if the habit sticks; monthly billing is the honest control group.',
})
