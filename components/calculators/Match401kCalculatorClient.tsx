'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { Match401kCalculatorL10n } from '@/lib/i18n/tools-l10n/401k-match-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

// ── 401(k) 雇主匹配计算器 ──
// IRS 401(k) 年度限额(官方公告):
// 2026: Notice 2025-67 — elective deferral $24,500, §401(a)(17) comp cap $360,000;
// 2027: Notice 2026-66 (IR-2026-136, 2026-11-12) — deferral $25,500, comp cap $375,000.
const K401_LIMITS: Record<string, { deferral: number; comp: number }> = {
  '2026': { deferral: 24500, comp: 360000 },
  '2027': { deferral: 25500, comp: 375000 },
}

function match401kCalc(v: Record<string, string>) {
  const salary = toNumStrict(v.salary)
  const contribPct = toNum(v.contribPct)
  const matchPct = toNum(v.matchPct)
  const limitPct = toNum(v.matchLimitPct)
  if (isNaN(salary) || salary <= 0 || contribPct < 0 || matchPct < 0 || matchPct > 100 || limitPct <= 0 || isNaN(limitPct)) return null
  const limits = K401_LIMITS[v.taxYear] ?? K401_LIMITS['2026']
  const deferralLimit = limits.deferral
  const compForMatch = Math.min(salary, limits.comp)
  const yourContribution = Math.min(salary * (contribPct / 100), deferralLimit)
  const matchedPortion = Math.min(contribPct, limitPct, (deferralLimit / compForMatch) * 100)
  const match = compForMatch * (matchPct / 100) * (matchedPortion / 100)
  const maxMatch = compForMatch * (matchPct / 100) * (limitPct / 100)
  const unclaimed = Math.max(0, maxMatch - match)
  return { yourContribution, match, maxMatch, unclaimed }
}


const tui = makeRegistryTui({ '401k-match-calculator': Match401kCalculatorL10n })

export const Match401kCalculatorClient = makeCalculatorClient({
  slug: '401k-match-calculator',
  l10n: Match401kCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'taxYear', label: 'Tax year', default: '2026', options: [
      { label: '2026 ($24,500)', value: '2026' },
      { label: '2027 ($25,500)', value: '2027' },
    ]},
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
    { key: 'unclaimedMatch', label: 'Free money left on table' },
  ],
  outputsForValues: (v) => {
    const r = match401kCalc(v)
    const leftZero = r !== null && r.unclaimed < 0.5
    return [
      { key: 'employerMatch', label: 'Employer match this year', highlight: true },
      { key: 'yourContribution', label: 'Your contribution' },
      { key: 'maxMatch', label: 'Max possible match' },
      // FREE MONEY LEFT ON TABLE 为 0 时隐藏「提高缴存比例」催促文案(sublabel 不渲染)
      {
        key: 'unclaimedMatch',
        label: 'Free money left on table',
        ...(leftZero ? {} : { sublabel: 'Raise your contribution to capture it' }),
      },
    ]
  },
  compute: (v, locale) => {
    const r = match401kCalc(v)
    if (!r) {
      return {
        employerMatch: `⚠️ ${tui('401k-match-calculator', locale, 'errInvalid', 'Enter a valid salary and non-negative rates (match ≤ 100%)')}`,
        yourContribution: '—', maxMatch: '—', unclaimedMatch: '—',
      }
    }
    return {
      employerMatch: fmtUSD(r.match, 0),
      yourContribution: fmtUSD(r.yourContribution, 0),
      maxMatch: fmtUSD(r.maxMatch, 0),
      unclaimedMatch: fmtUSD(r.unclaimed, 0),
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
  note: '💰 Match formulas vary: dollar-for-dollar (100% up to X%) is the most generous, 50% up to 6% the most common. Matching stops at the cap — contributing more still grows tax-advantaged, just without extra match. IRS elective deferral / §401(a)(17) limits by selected tax year: 2026 $24,500 / $360,000 (Notice 2025-67); 2027 $25,500 / $375,000 (Notice 2026-66); catch-up contributions at 50+ not modeled.',
})
