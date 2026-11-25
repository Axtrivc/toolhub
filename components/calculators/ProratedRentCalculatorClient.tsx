'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNumStrict } from '@/lib/format'
import { ProratedRentCalculatorL10n } from '@/lib/i18n/tools-l10n/prorated-rent-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'prorated-rent-calculator': ProratedRentCalculatorL10n })

// ───────────────────────────────────────────
// Prorated Rent Calculator(按天比例房租)
// ───────────────────────────────────────────
export const ProratedRentCalculatorClient = makeCalculatorClient({
  slug: 'prorated-rent-calculator',
  l10n: ProratedRentCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'rent', label: 'Monthly rent', suffix: '$', default: '1800', slider: { min: 200, max: 10000, step: 25 } },
    { key: 'date', label: 'Move-in / move-out date', type: 'text', default: '2026-11-10', placeholder: 'YYYY-MM-DD' },
    // 分段控件选项文案必须短:SegmentedControl 各段 ~100px 文本空间,360px
    // 移动端长文案会被 truncate 成 "First month (mo…" —— 语义不完整。
    // move-in/move-out 的完整语义由字段标签(Prorating)与 note 承担。
    { key: 'period', label: 'Prorating', default: 'first', options: [
      { label: 'First month', value: 'first' },
      { label: 'Last month', value: 'last' },
    ]},
    { key: 'basis', label: 'Daily rate basis', default: 'month', options: [
      { label: 'Days in month', value: 'month' },
      { label: '365-day year', value: 'year' },
    ]},
  ],
  outputs: [
    { key: 'prorated', label: 'Prorated rent', highlight: true },
    { key: 'daysCharged', label: 'Days charged' },
    { key: 'dailyRate', label: 'Daily rate' },
    { key: 'altAmount', label: 'Other convention' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('prorated-rent-calculator', locale, key, fb)
    const rent = toNumStrict(v.rent)
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec((v.date ?? '').trim())
    if (!(rent > 0) || !m) {
      return {
        prorated: `⚠️ ${T('errInvalid', 'Enter positive rent and a date as YYYY-MM-DD')}`,
        daysCharged: '—', dailyRate: '—', altAmount: '—',
      }
    }
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3])
    const daysInMonth = new Date(y, mo, 0).getDate()
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth) {
      return {
        prorated: `⚠️ ${T('errInvalid', 'Enter positive rent and a date as YYYY-MM-DD')}`,
        daysCharged: '—', dailyRate: '—', altAmount: '—',
      }
    }
    const days = v.period === 'last' ? d : daysInMonth - d + 1
    const dailyM = rent / daysInMonth
    const dailyY = (rent * 12) / 365
    const byMonth = dailyM * days
    const byYear = dailyY * days
    return {
      prorated: v.basis === 'year' ? fmtUSD(byYear, 2) : fmtUSD(byMonth, 2),
      daysCharged: `${days} ${T('daysWord', 'days')}`,
      dailyRate: fmtUSD(v.basis === 'year' ? dailyY : dailyM, 2),
      altAmount: v.basis === 'year' ? fmtUSD(byMonth, 2) : fmtUSD(byYear, 2),
    }
  },
  chart: { kind: 'compare', title: 'Month basis vs 365-day basis' },
  compare: (v) => {
    const rent = toNumStrict(v.rent)
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec((v.date ?? '').trim())
    if (!(rent > 0) || !m) return null
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3])
    if (mo < 1 || mo > 12) return null
    const daysInMonth = new Date(y, mo, 0).getDate()
    if (d < 1 || d > daysInMonth) return null
    const days = v.period === 'last' ? d : daysInMonth - d + 1
    return {
      rows: [
        { label: 'By days in month', segments: [{ label: 'Prorated rent', value: (rent / daysInMonth) * days, color: 'var(--chart-coral)' }] },
        { label: 'By 365-day year', segments: [{ label: 'Prorated rent', value: ((rent * 12) / 365) * days, color: 'var(--chart-teal)' }] },
      ],
      formatTotal: (n) => fmtUSD(n, 2),
    }
  },
  note: '📅 Moving in on the 10th of a 30-day month with $1,800 rent: you owe for 21 days. The month basis ($60.00/day) is the most common in US leases; the 365-day basis ($59.18/day) spreads the same rent across a uniform year. Your lease controls — check it before you negotiate, and remember February makes the month basis most expensive per day.',
})
