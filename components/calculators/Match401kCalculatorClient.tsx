'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { Match401kCalculatorL10n } from '@/lib/i18n/tools-l10n/401k-match-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ '401k-match-calculator': Match401kCalculatorL10n })

// ── 401(k) 雇主匹配计算器 ──
export const Match401kCalculatorClient = makeCalculatorClient({
  slug: '401k-match-calculator',
  l10n: Match401kCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'salary', label: 'Annual salary', suffix: '$', default: '75000', slider: { min: 20000, max: 400000, step: 2500 } },
    { key: 'contribPct', label: 'Your contribution', suffix: '%', default: '4', slider: { min: 0, max: 30, step: 0.5 } },
    { key: 'matchPct', label: 'Employer match rate', suffix: '¢/$', default: '50', slider: { min: 10, max: 100, step: 5 } },
    { key: 'matchLimitPct', label: 'Match applies up to', suffix: '% of pay', default: '6', slider: { min: 1, max: 15, step: 0.5 } },
  ],
  presets: [
    { label: 'Typical: 50% up to 6%', values: { matchPct: '50', matchLimitPct: '6', contribPct: '6' } },
    { label: 'Dollar-for-dollar up to 4%', values: { matchPct: '100', matchLimitPct: '4', contribPct: '4' } },
    { label: 'Generous: 100% up to 5%', values: { matchPct: '100', matchLimitPct: '5', contribPct: '5' } },
  ],
  outputs: [
    { key: 'employerMatch', label: 'Employer match this year', highlight: true },
    { key: 'yourContribution', label: 'Your contribution' },
    { key: 'maxMatch', label: 'Max possible match' },
    { key: 'unclaimedMatch', label: 'Free money left on table', sublabel: 'Raise your contribution to capture it' },
  ],
  compute: (v, locale) => {
    const salary = toNumStrict(v.salary)
    const contribPct = toNum(v.contribPct)
    const matchPct = toNum(v.matchPct)
    const limitPct = toNum(v.matchLimitPct)
    if (isNaN(salary) || salary <= 0 || contribPct < 0 || matchPct < 0 || matchPct > 100 || limitPct <= 0) {
      return {
        employerMatch: `⚠️ ${tui('401k-match-calculator', locale, 'errInvalid', 'Enter a valid salary and non-negative rates (match ≤ 100%)')}`,
        yourContribution: '—', maxMatch: '—', unclaimedMatch: '—',
      }
    }
    // IRS 限额(Notice 2026-66,2027 年):员工 elective deferral 上限 $25,500;
    // 匹配等缴存计算的年薪酬上限 $375,000(2026 年为 $24,500 / $360,000)。滑块上限组合($400k × 30%)若不设限,
    // "Your contribution" 会显示 $120,000、匹配按全额工资算,双双超出法定口径。
    const deferralLimit = 25500
    const compForMatch = Math.min(salary, 375000)
    const yourContribution = Math.min(salary * (contribPct / 100), deferralLimit)
    // 匹配只作用于工资前 limitPct%:超过上限的自缴部分照常免税,但不再有匹配。
    // 缴存被美元上限截断时,实际参与匹配的比例也随之封顶(deferralLimit/comp)。
    const matchedPortion = Math.min(contribPct, limitPct, (deferralLimit / compForMatch) * 100)
    const match = compForMatch * (matchPct / 100) * (matchedPortion / 100)
    const maxMatch = compForMatch * (matchPct / 100) * (limitPct / 100)
    return {
      employerMatch: fmtUSD(match, 0),
      yourContribution: fmtUSD(yourContribution, 0),
      maxMatch: fmtUSD(maxMatch, 0),
      unclaimedMatch: fmtUSD(Math.max(0, maxMatch - match), 0),
    }
  },
  chart: {
    title: 'Annual money going into your 401(k)',
    slices: [
      { valueKey: 'yourContribution', label: 'Your contribution', color: 'var(--chart-coral)' },
      { valueKey: 'employerMatch', label: 'Employer match', color: 'var(--chart-teal)' },
      { valueKey: 'unclaimedMatch', label: 'Unclaimed match', color: 'var(--chart-ink)' },
    ],
    centerLabel: 'Annual total',
  },
  note: '💰 Match formulas vary: dollar-for-dollar (100% up to X%) is the most generous, 50% up to 6% the most common. Matching stops at the cap — contributing more still grows tax-advantaged, just without extra match. Capture the match before any other investing. IRS limits apply (2027): elective deferrals max out at $25,500/yr (2026: $24,500), plus an $8,500 catch-up at 50+ or $11,750 at ages 60–63 (not modeled), and matching is figured on compensation up to $375,000 (2026: $360,000).',
})
