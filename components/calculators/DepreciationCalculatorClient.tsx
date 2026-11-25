'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { DepreciationCalculatorL10n } from '@/lib/i18n/tools-l10n/depreciation-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'depreciation-calculator': DepreciationCalculatorL10n })

// ───────────────────────────────────────────
// Depreciation Calculator (直线 / DDB / SYD)
// ───────────────────────────────────────────

/** 三种方法的逐年折旧序列(残值下限内置于 DDB)。输入非法返回 null。 */
function depSchedules(cost: number, salvage: number, life: number): { sl: number[]; ddb: number[]; syd: number[] } | null {
  if (!(cost > 0) || salvage < 0 || salvage >= cost || !Number.isInteger(life) || life < 1) return null
  const depreciable = cost - salvage
  const sl = Array(life).fill(depreciable / life)
  // DDB:2/n × 期初账面价值,提至残值为止(不含自动切直线,见 note)
  const ddbRate = 2 / life
  const ddb: number[] = []
  let book = cost
  for (let y = 0; y < life; y++) {
    const dep = Math.min(book * ddbRate, book - salvage)
    ddb.push(dep)
    book -= dep
  }
  // SYD:第 t 年 = (原值−残值) × (n−t+1) ÷ (n(n+1)/2)
  const sydSum = (life * (life + 1)) / 2
  const syd = Array.from({ length: life }, (_, i) => (depreciable * (life - i)) / sydSum)
  return { sl, ddb, syd }
}

export const DepreciationCalculatorClient = makeCalculatorClient({
  slug: 'depreciation-calculator',
  l10n: DepreciationCalculatorL10n,
  urlState: true,
  sample: { cost: '50000', salvage: '5000', life: '5', method: 'sl' },
  presets: [
    { label: 'Work truck $50k / 5y', values: { cost: '50000', salvage: '5000', life: '5', method: 'sl' } },
    { label: 'Laptop $2.4k / 4y', values: { cost: '2400', salvage: '0', life: '4', method: 'ddb' } },
    { label: 'Renovation $120k / 15y', values: { cost: '120000', salvage: '0', life: '15', method: 'syd' } },
  ],
  inputs: [
    { key: 'cost', label: 'Asset cost', suffix: '$', default: '50000', slider: { min: 100, max: 1000000, step: 500 } },
    { key: 'salvage', label: 'Salvage value', suffix: '$', default: '5000', slider: { min: 0, max: 200000, step: 500 } },
    { key: 'life', label: 'Useful life', suffix: 'years', default: '5', slider: { min: 1, max: 40, step: 1 } },
    { key: 'method', label: 'Method', default: 'sl', options: [
      { label: 'Straight', value: 'sl' },
      { label: 'Declining', value: 'ddb' },
      { label: 'Sum of yrs', value: 'syd' },
    ]},
  ],
  outputs: [
    { key: 'year1', label: 'Year 1 depreciation', highlight: true },
    { key: 'first3', label: 'Total — first 3 years' },
    { key: 'totalDep', label: 'Total depreciated over life' },
    { key: 'endBook', label: 'Book value at end of life' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tui('depreciation-calculator', locale, k, fb)
    const cost = toNumStrict(v.cost)
    const salvage = toNum(v.salvage)
    const life = Math.round(toNum(v.life))
    const s = depSchedules(cost, salvage, life)
    if (!s) {
      return { year1: `⚠️ ${T('errInvalid', 'Cost must be positive, salvage below cost, life at least 1 year')}`, first3: '—', totalDep: '—', endBook: '—' }
    }
    const chosen = v.method === 'ddb' ? s.ddb : v.method === 'syd' ? s.syd : s.sl
    const first3 = chosen.slice(0, Math.min(3, chosen.length)).reduce((a, b) => a + b, 0)
    return {
      year1: fmtUSD(chosen[0]),
      first3: fmtUSD(first3),
      totalDep: fmtUSD(chosen.reduce((a, b) => a + b, 0)),
      endBook: fmtUSD(cost - chosen.reduce((a, b) => a + b, 0)),
    }
  },
  chart: { kind: 'series', title: 'Book value by year — three methods' },
  series: (v) => {
    const cost = toNumStrict(v.cost)
    const salvage = toNum(v.salvage)
    const life = Math.round(toNum(v.life))
    const s = depSchedules(cost, salvage, life)
    if (!s) return null
    const books = (deps: number[]) => {
      const out = [cost]
      let b = cost
      for (const d of deps) {
        b -= d
        out.push(b)
      }
      return out
    }
    return {
      xLabels: Array.from({ length: life + 1 }, (_, i) => `Y${i}`),
      lines: [
        { key: 'sl', label: 'Straight line', color: 'var(--chart-coral)', points: books(s.sl) },
        { key: 'ddb', label: 'Double declining', color: 'var(--chart-teal)', points: books(s.ddb) },
        { key: 'syd', label: 'Sum of years digits', color: 'var(--chart-amber)', points: books(s.syd) },
      ],
      formatY: (n) => fmtUSD(n, 0),
    }
  },
  note: '📊 Straight line spreads (cost − salvage) ÷ life evenly; DDB applies 2 ÷ life to the remaining book value, floored at salvage; SYD weights each year by remaining life over n(n+1)/2. US tax returns actually use MACRS — no salvage, fixed property classes, half-year convention — while these methods drive book/GAAP depreciation.',
})
