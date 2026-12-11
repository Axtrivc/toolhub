'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { cdCalculatorL10n } from '@/lib/i18n/tools-l10n/cd-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'cd-calculator': cdCalculatorL10n })

// ───────────────────────────────────────────
// CD Calculator(定存单计算器,含提前支取罚金模拟)
// ───────────────────────────────────────────
export const CdCalculatorClient = makeCalculatorClient({
  slug: 'cd-calculator',
  l10n: cdCalculatorL10n,
  urlState: true,
  presets: [
    { label: '1-Year CD (4.5% APY)', values: { deposit: '10000', apy: '4.5', term: '12' } },
    { label: '6-Month CD (4.4% APY)', values: { deposit: '5000', apy: '4.4', term: '6' } },
    { label: '3-Year Jumbo (4.5% APY)', values: { deposit: '100000', apy: '4.5', term: '36' } },
  ],
  inputs: [
    { key: 'deposit', label: 'Deposit amount', suffix: '$', default: '10000' },
    { key: 'apy', label: 'APY (annual yield)', suffix: '%', default: '4.5', slider: { min: 0, max: 8, step: 0.05 } },
    {
      key: 'term',
      label: 'Term length',
      default: '12',
      options: [
        { label: '3 months', value: '3' },
        { label: '6 months', value: '6' },
        { label: '12 months', value: '12' },
        { label: '24 months', value: '24' },
        { label: '36 months', value: '36' },
        { label: '60 months', value: '60' },
      ],
    },
    {
      key: 'compound',
      label: 'Compounding',
      default: 'daily',
      options: [
        { label: 'Daily', value: 'daily' },
        { label: 'Monthly', value: 'monthly' },
        { label: 'Quarterly', value: 'quarterly' },
      ],
    },
    { key: 'exitAt', label: 'Early exit at', suffix: '% of term', default: '50', slider: { min: 5, max: 100, step: 5 } },
    {
      key: 'penalty',
      label: 'Early-withdrawal penalty',
      default: '3',
      options: [
        { label: '1 month of interest', value: '1' },
        { label: '3 months of interest', value: '3' },
        { label: '6 months of interest', value: '6' },
      ],
    },
  ],
  outputs: [
    { key: 'maturityValue', label: 'Value at maturity', highlight: true },
    { key: 'totalInterest', label: 'Interest at maturity' },
    { key: 'earlyExitValue', label: 'Early-exit value', sublabel: 'If you cash out early' },
    { key: 'penaltyCost', label: 'Penalty cost', sublabel: 'Interest forfeited' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('cd-calculator', locale, key, fb)
    const deposit = toNum(v.deposit)
    const apy = toNum(v.apy)
    const termMonths = toNum(v.term)
    const exitAt = toNum(v.exitAt)
    const penaltyMonths = toNum(v.penalty)
    if (deposit <= 0 || apy < 0 || termMonths <= 0 || !(exitAt > 0) || penaltyMonths <= 0 || !Number.isFinite(deposit) || !Number.isFinite(apy) || !Number.isFinite(termMonths)) {
      return {
        maturityValue: `⚠️ ${T('errInvalid', 'Deposit and term must be greater than 0')}`,
        totalInterest: '—', earlyExitValue: '—', penaltyCost: '—',
      }
    }
    // APY 直接折算有效年增长;按计息频率离散复利到期限与提前退出时点
    const n = v.compound === 'monthly' ? 12 : v.compound === 'quarterly' ? 4 : 365
    const grow = (months: number) => deposit * Math.pow(1 + apy / 100 / n, (n * months) / 12)
    const maturity = grow(termMonths)
    const interest = maturity - deposit
    // 提前支取:按 exitAt% 处的已计利息,扣 penaltyMonths 个月的单利罚金;
    // 罚金只吃利息不吃本金,利息不够扣时到手即本金
    const exitMonths = (termMonths * Math.min(100, exitAt)) / 100
    const accrued = grow(exitMonths) - deposit
    const penalty = deposit * (apy / 100 / 12) * penaltyMonths
    const earlyValue = deposit + Math.max(0, accrued - penalty)
    return {
      maturityValue: fmtUSD(maturity, 0),
      totalInterest: fmtUSD(interest, 0),
      earlyExitValue: fmtUSD(earlyValue, 0),
      penaltyCost: fmtUSD(Math.min(accrued, penalty), 0),
    }
  },
  chart: { kind: 'compare', title: 'Hold to Maturity vs Early Exit' },
  compare: (v) => {
    const deposit = toNum(v.deposit)
    const apy = toNum(v.apy)
    const termMonths = toNum(v.term)
    const exitAt = toNum(v.exitAt)
    const penaltyMonths = toNum(v.penalty)
    if (!(deposit > 0) || !(apy >= 0) || !(termMonths > 0) || !(exitAt > 0) || !(penaltyMonths > 0)) return null
    const n = v.compound === 'monthly' ? 12 : v.compound === 'quarterly' ? 4 : 365
    const grow = (months: number) => deposit * Math.pow(1 + apy / 100 / n, (n * months) / 12)
    const maturityInterest = grow(termMonths) - deposit
    const exitMonths = (termMonths * Math.min(100, exitAt)) / 100
    const accrued = grow(exitMonths) - deposit
    const penalty = Math.min(accrued, deposit * (apy / 100 / 12) * penaltyMonths)
    return {
      rows: [
        {
          label: 'Hold to maturity',
          segments: [
            { label: 'Principal', value: deposit, color: 'var(--chart-muted)' },
            { label: 'Interest kept', value: maturityInterest, color: 'var(--chart-teal)' },
          ],
        },
        {
          label: 'Early exit',
          segments: [
            { label: 'Principal', value: deposit, color: 'var(--chart-muted)' },
            { label: 'Interest kept', value: Math.max(0, accrued - penalty), color: 'var(--chart-coral)' },
            { label: 'Penalty forfeited', value: penalty, color: 'var(--chart-ink)' },
          ],
        },
      ],
      formatTotal: (nn) => fmtUSD(nn, 0),
    }
  },
  note: '💰 Early-withdrawal penalties are charged against accrued interest (never principal) at most US banks — typically 3 months of interest for short CDs and up to 12 for 5-year terms. The "Early exit at" slider lets you model breaking the CD partway through. The 4.5% default reflects a typical top 1-year CD APY (Bankrate\'s best 1-year CDs ranged 4.05%-5.00%, rates updated Dec 4-10, 2026; checked 2026-12).',
})
