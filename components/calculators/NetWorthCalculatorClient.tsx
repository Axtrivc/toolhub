'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum } from '@/lib/format'
import { netWorthCalculatorL10n } from '@/lib/i18n/tools-l10n/net-worth-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'net-worth-calculator': netWorthCalculatorL10n })

export const NetWorthCalculatorClient = makeCalculatorClient({
  slug: 'net-worth-calculator',
  l10n: netWorthCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'assets', label: 'Total assets (cash, home, investments)', suffix: '$', default: '250000' },
    { key: 'liabilities', label: 'Total liabilities (mortgage, loans, debt)', suffix: '$', default: '150000' },
  ],
  outputs: [
    { key: 'networth', label: 'Your net worth', highlight: true },
    { key: 'ratio', label: 'Assets-to-debt ratio' },
  ],
  compute: (v, locale) => {
    const a = toNum(v.assets)
    const l = toNum(v.liabilities)
    const nw = a - l
    const ratio = l > 0 ? a / l : Infinity
    return {
      networth: fmtUSD(nw),
      ratio: isFinite(ratio) ? `${fmtNum(ratio, 2)} : 1` : tui('net-worth-calculator', locale, 'noDebt', 'No debt'),
      // 供 chart 用:资产 vs 负债的规模对比
      assetsOut: fmtUSD(a, 0),
      liabilitiesOut: fmtUSD(l, 0),
    }
  },
  note: '💎 Net worth = what you own minus what you owe. The median US net worth is ~$192,000; $1M+ puts a household in roughly the top 10-15%.',
  chart: {
    title: 'Assets vs Liabilities',
    centerLabel: 'Total',
    slices: [
      { valueKey: 'assetsOut', label: 'Assets (what you own)', color: 'var(--chart-teal)' },
      { valueKey: 'liabilitiesOut', label: 'Liabilities (what you owe)', color: 'var(--chart-ink)' },
    ],
  },
})
