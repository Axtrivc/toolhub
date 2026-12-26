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
    { key: 'penaltyCost', label: 'Penalty cost', sublabel: 'Interest first, then principal if needed' },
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
    // APY 为有效年化收益率:任意月数余额 = P × (1 + APY)^(months/12)
    const grow = (months: number) => deposit * Math.pow(1 + apy / 100, months / 12)
    const maturity = grow(termMonths)
    const interest = maturity - deposit
    // 提前支取:罚金 = penaltyMonths 个月的利息(等效月利率 r_m = (1+APY)^(1/12) − 1)。
    // 先扣已计提利息;若已计提利息不足以覆盖罚金,多数银行会扣减本金。
    const exitMonths = (termMonths * Math.min(100, exitAt)) / 100
    const earlyBalance = grow(exitMonths)
    const monthlyRate = Math.pow(1 + apy / 100, 1 / 12) - 1
    const penalty = deposit * monthlyRate * penaltyMonths
    const earlyValue = Math.max(0, earlyBalance - penalty)
    return {
      maturityValue: fmtUSD(maturity, 2),
      totalInterest: fmtUSD(interest, 2),
      earlyExitValue: fmtUSD(earlyValue, 2),
      penaltyCost: fmtUSD(penalty, 2),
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
    const grow = (months: number) => deposit * Math.pow(1 + apy / 100, months / 12)
    const maturityInterest = grow(termMonths) - deposit
    const exitMonths = (termMonths * Math.min(100, exitAt)) / 100
    const earlyValue = Math.max(0, grow(exitMonths) - deposit * (Math.pow(1 + apy / 100, 1 / 12) - 1) * penaltyMonths)
    return {
      rows: [
        {
          label: 'Hold to maturity',
          segments: [
            { label: 'Principal', value: deposit, color: 'var(--chart-muted)' },
            { label: 'Interest earned', value: maturityInterest, color: 'var(--chart-teal)' },
          ],
        },
        {
          label: 'Early exit payout',
          segments: [
            { label: 'Principal remaining', value: Math.min(deposit, earlyValue), color: 'var(--chart-muted)' },
            { label: 'Interest kept', value: Math.max(0, earlyValue - deposit), color: 'var(--chart-teal)' },
          ],
        },
      ],
      formatTotal: (nn) => fmtUSD(nn, 0),
    }
  },
  note: '💰 APY is the effective annual yield: maturity = Deposit × (1 + APY)^(months/12). Early-withdrawal penalties are deducted from accrued interest first; if accrued interest is not enough to cover the penalty, most banks deduct the remaining shortfall from principal. The "Early exit at" slider lets you model breaking the CD partway through. Typical penalties: 3 months of interest for short CDs, up to 12 for 5-year terms. The 4.5% default is a typical top 1-year CD APY (Bankrate\'s best ranged 4.05%-5.00%, checked 2026-12).',
})
