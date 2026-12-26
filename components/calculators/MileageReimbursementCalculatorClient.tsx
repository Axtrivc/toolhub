'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { MileageReimbursementCalculatorL10n } from '@/lib/i18n/tools-l10n/mileage-reimbursement-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'mileage-reimbursement-calculator': MileageReimbursementCalculatorL10n })

// ───────────────────────────────────────────
// Mileage Reimbursement Calculator (IRS 费率)
// ───────────────────────────────────────────
// IRS 标准费率(/英里):moving 与 medical 同率;charitable 为成文法固定值。
// 2026 年罕见年中上调:1–6 月与 7–12 月分档(irs.gov/tax-professionals/standard-mileage-rates)
const IRS_MILEAGE_RATES: Record<string, { business: number; medical: number; moving: number; charitable: number }> = {
  '2026H2': { business: 0.76, medical: 0.235, moving: 0.235, charitable: 0.14 },
  '2026H1': { business: 0.725, medical: 0.205, moving: 0.205, charitable: 0.14 },
  '2025': { business: 0.7, medical: 0.21, moving: 0.21, charitable: 0.14 },
  '2024': { business: 0.67, medical: 0.21, moving: 0.21, charitable: 0.14 },
}

/** 费率年度在结果里的人类可读写法(下拉值 '2026H1' → '2026 Jan–Jun') */
const MILEAGE_YEAR_LABELS: Record<string, string> = {
  '2026H2': '2026 Jul–Dec',
  '2026H1': '2026 Jan–Jun',
  '2025': '2025',
  '2024': '2024',
}

export const MileageReimbursementCalculatorClient = makeCalculatorClient({
  slug: 'mileage-reimbursement-calculator',
  l10n: MileageReimbursementCalculatorL10n,
  urlState: true,
  sample: { miles: '1200', purpose: 'business', year: '2026H2', customRate: '0.35' },
  presets: [
    { label: '2026 business trip', values: { miles: '1200', purpose: 'business', year: '2026H2' } },
    { label: 'Medical mileage 2026', values: { miles: '240', purpose: 'medical', year: '2026H2' } },
    { label: 'Volunteer driving', values: { miles: '150', purpose: 'charitable', year: '2026H2' } },
  ],
  inputs: [
    { key: 'miles', label: 'Miles driven', suffix: 'miles', default: '1200', slider: { min: 1, max: 100000, step: 10 } },
    { key: 'purpose', label: 'Purpose', default: 'business', options: [
      { label: 'Work', value: 'business' },
      { label: 'Medical', value: 'medical' },
      { label: 'Moving', value: 'moving' },
      { label: 'Charity', value: 'charitable' },
    ]},
    { key: 'year', label: 'Rate year', default: '2026H2', options: [
      { label: '2026 (Jul–Dec)', value: '2026H2' },
      { label: '2026 (Jan–Jun)', value: '2026H1' },
      { label: '2025', value: '2025' },
      { label: '2024', value: '2024' },
      { label: 'Custom', value: 'custom' },
    ]},
    { key: 'customRate', label: 'Custom rate per mile', suffix: '$', default: '0.35', slider: { min: 0, max: 2, step: 0.01 } },
  ],
  outputs: [
    { key: 'reimbursement', label: 'Reimbursement amount', highlight: true },
    { key: 'rate', label: 'Rate applied' },
    { key: 'ctx', label: 'Purpose note' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tui('mileage-reimbursement-calculator', locale, k, fb)
    const miles = toNumStrict(v.miles)
    const custom = toNum(v.customRate)
    if (Number.isNaN(miles) || miles < 0 || (v.year === 'custom' && custom < 0)) {
      return { reimbursement: `⚠️ ${T('errInvalid', 'Enter non-negative numbers for miles and rate')}`, rate: '—', ctx: '—' }
    }
    const year = v.year === 'custom' ? null : IRS_MILEAGE_RATES[v.year]
    const rate = year ? year[v.purpose as 'business' | 'medical' | 'moving' | 'charitable'] ?? year.business : custom
    const yearLabel = year ? `${MILEAGE_YEAR_LABELS[v.year] ?? v.year} · ` : ''
    const purposeLabel = T(`opt.purpose.${v.purpose}`, v.purpose)
    const ctx =
      v.purpose === 'business' ? T('ctx.business', 'Self-employed: deduct against business income')
      : v.purpose === 'medical' ? T('ctx.medical', 'Deductible only for costs above 7.5% of AGI')
      : v.purpose === 'moving' ? T('ctx.moving', 'Active-duty Armed Forces under orders only')
      : T('ctx.charitable', 'Volunteer mileage for qualified nonprofits')
    return {
      reimbursement: fmtUSD(miles * rate),
      rate: '$' + rate.toFixed(3) + '/mile (' + yearLabel + purposeLabel + ')',
      ctx,
    }
  },
  chart: { kind: 'compare', title: 'Same miles, four purposes' },
  compare: (v) => {
    const miles = toNumStrict(v.miles)
    // 跟随所选费率年度;custom/未知年度退回最新已公布费率(2026 Jul–Dec;2027 尚未公布)
    const rates = IRS_MILEAGE_RATES[v.year] ?? IRS_MILEAGE_RATES['2026H2']
    if (Number.isNaN(miles) || miles < 0) return null
    const cents = (n: number) => `${Math.round(n * 1000) / 10}¢`
    const row = (label: string, rate: number, color: string) => ({
      label,
      segments: [{ label: 'Reimbursement', value: miles * rate, color }],
    })
    return {
      rows: [
        row('Business rate', rates.business, 'var(--chart-coral)'),
        row('Medical rate', rates.medical, 'var(--chart-teal)'),
        row('Moving rate', rates.moving, 'var(--chart-amber)'),
        row('Charitable rate', rates.charitable, 'var(--chart-rust)'),
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '🚗 2026 IRS standard rates: 72.5¢ business for Jan–Jun and 76¢ from Jul 1 (a rare mid-year increase), 20.5¢ medical/moving in H1 and 23.5¢ in H2, 14¢ charitable (statutory, rarely moves; 2025 was 70¢/21¢). The rate bundles fuel, maintenance, insurance, and depreciation, which is why it beats gas-only math.',
})
