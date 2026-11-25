'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum } from '@/lib/format'
import { SmokingCostCalculatorL10n } from '@/lib/i18n/tools-l10n/smoking-cost-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'smoking-cost-calculator': SmokingCostCalculatorL10n })

// ───────────────────────────────────────────
// Smoking Cost Calculator (烟钱 + 投资反事实)
// ───────────────────────────────────────────
export const SmokingCostCalculatorClient = makeCalculatorClient({
  slug: 'smoking-cost-calculator',
  l10n: SmokingCostCalculatorL10n,
  urlState: true,
  sample: { perDay: '15', packPrice: '12', returnRate: '7' },
  presets: [
    { label: 'Pack a day, $12', values: { perDay: '20', packPrice: '12', returnRate: '7' } },
    { label: 'Half pack, $15 (big city)', values: { perDay: '10', packPrice: '15', returnRate: '7' } },
    { label: 'Light smoker, 5 a day', values: { perDay: '5', packPrice: '8', returnRate: '5' } },
  ],
  inputs: [
    { key: 'perDay', label: 'Cigarettes per day', suffix: 'cigs', default: '15', slider: { min: 1, max: 60, step: 1 } },
    { key: 'packPrice', label: 'Price per pack (20)', suffix: '$', default: '12', slider: { min: 3, max: 30, step: 0.25 } },
    { key: 'returnRate', label: 'Investment return', suffix: '%/yr', default: '7', slider: { min: 0, max: 15, step: 0.5 } },
  ],
  outputs: [
    { key: 'weekly', label: 'Weekly cost' },
    { key: 'yearly', label: 'Yearly cost', highlight: true },
    { key: 'tenYear', label: '10-year cost' },
    { key: 'invested10', label: 'Same money invested (10 yr)' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tui('smoking-cost-calculator', locale, k, fb)
    const perDay = toNum(v.perDay)
    const packPrice = toNum(v.packPrice)
    const r = toNum(v.returnRate) / 100
    if (perDay < 0 || !(packPrice > 0) || r < 0) {
      return { weekly: '—', yearly: `⚠️ ${T('errInvalid', 'Cigarettes cannot be negative, pack price must be above 0')}`, tenYear: '—', invested10: '—' }
    }
    // 每天抽 perDay 支,按 20 支/包折算;一年按 365 天
    const daily = (perDay / 20) * packPrice
    const yearly = daily * 365
    const weekly = daily * 7
    // 投资反事实:每年的烟钱年末一次性投入,按年复利滚 10 年(r=0 时退化为逐年累加)
    const invested = r > 0 ? yearly * ((Math.pow(1 + r, 10) - 1) / r) : yearly * 10
    return {
      weekly: fmtUSD(weekly),
      yearly: fmtUSD(yearly),
      tenYear: fmtUSD(yearly * 10),
      invested10: fmtUSD(invested),
    }
  },
  chart: { kind: 'series', title: 'Spent vs invested (10 years)' },
  series: (v) => {
    const perDay = toNum(v.perDay)
    const packPrice = toNum(v.packPrice)
    const r = toNum(v.returnRate) / 100
    if (perDay < 0 || !(packPrice > 0) || r < 0) return null
    const yearly = (perDay / 20) * packPrice * 365
    const years = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    return {
      // 第 9 格置空:移动端窄 viewBox 的抽稀刻度是 Now/Y3/Y6/Y9/Y10,末位强制补上的
      // 'Y10' 会与 'Y9' 像素级叠死;桌面刻度(Now/Y2/Y4/.../Y10)不含第 9 格,不受影响
      xLabels: years.map((y) => (y === 0 ? 'Now' : y === 9 ? '' : `Y${y}`)),
      lines: [
        { key: 'smoked', label: 'Cigarette money', color: 'var(--chart-ink)', points: years.map((y) => yearly * y) },
        { key: 'invested', label: 'Same money invested', color: 'var(--chart-teal)', points: years.map((y) => (r > 0 ? yearly * ((Math.pow(1 + r, y) - 1) / r) : yearly * y)), area: true },
      ],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
  note: '🚬 At a pack a day and $12 a pack, smoking costs about $4,380 a year — a decent car payment or most of a maxed Roth IRA contribution. The invested line assumes the yearly money goes in once a year at your chosen return; quitting also buys back the hours, lungs, and insurance surcharges this tool cannot price.',
})
