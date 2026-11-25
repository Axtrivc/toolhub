'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { WeddingBudgetCalculatorL10n } from '@/lib/i18n/tools-l10n/wedding-budget-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'wedding-budget-calculator': WeddingBudgetCalculatorL10n })

// ── 婚礼预算分配 ──
export const WeddingBudgetCalculatorClient = makeCalculatorClient({
  slug: 'wedding-budget-calculator',
  l10n: WeddingBudgetCalculatorL10n,
  // 预算+人数均非个人敏感数据,伴侣间分享分配方案常用(B3)
  urlState: true,
  inputs: [
    { key: 'total', label: 'Total budget', suffix: '$', default: '25000', slider: { min: 1000, max: 150000, step: 500 } },
    { key: 'guests', label: 'Guest count', default: '80', slider: { min: 10, max: 400, step: 5 } },
  ],
  outputs: [
    { key: 'venue', label: 'Venue & rentals (25%)' },
    { key: 'catering', label: 'Catering & bar (30%)' },
    { key: 'photo', label: 'Photo & video (15%)' },
    { key: 'attire', label: 'Attire & beauty (10%)' },
    { key: 'music', label: 'Music/DJ & flowers (10%)' },
    { key: 'misc', label: 'Stationery, favors & buffer (10%)' },
    { key: 'perGuest', label: 'Cost per guest', highlight: true },
  ],
  compute: (v, locale) => {
    const total = toNumStrict(v.total)
    const guests = Math.max(1, Math.round(toNum(v.guests)))
    if (isNaN(total) || total <= 0) {
      // 错误串须落在 highlight 输出(perGuest)上,工厂才会渲染红卡错误态
      return { venue: '—', catering: '—', photo: '—', attire: '—', music: '—', misc: '—', perGuest: `⚠️ ${tui('wedding-budget-calculator', locale, 'errInvalidBudget', 'Enter a valid budget')}` }
    }
    const pct = (p: number) => fmtUSD((total * p) / 100)
    return {
      venue: pct(25),
      catering: pct(30),
      photo: pct(15),
      attire: pct(10),
      music: pct(10),
      misc: pct(10),
      perGuest: fmtUSD(total / guests),
    }
  },
  chart: {
    title: 'Budget breakdown',
    slices: [
      { valueKey: 'venue', label: 'Venue & rentals', color: 'var(--chart-coral)' },
      { valueKey: 'catering', label: 'Catering & bar', color: 'var(--chart-teal)' },
      { valueKey: 'photo', label: 'Photo & video', color: 'var(--chart-rust)' },
      { valueKey: 'attire', label: 'Attire & beauty', color: 'var(--chart-tan)' },
      { valueKey: 'music', label: 'Music & flowers', color: 'var(--chart-amber)' },
      { valueKey: 'misc', label: 'Stationery & buffer', color: 'var(--chart-muted)' },
    ],
    centerLabel: 'Total',
  },
  note: '💍 Percentages reflect common US planning guidance; venue+catering typically absorb over half. Per-guest cost is the lever that moves everything else — trimming 10 guests frees more than skipping favors.',
})
