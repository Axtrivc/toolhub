'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum } from '@/lib/format'
import { EvChargingCostCalculatorL10n } from '@/lib/i18n/tools-l10n/ev-charging-cost-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'ev-charging-cost-calculator': EvChargingCostCalculatorL10n })

// ── 电动车充电成本计算器 ──
export const EvChargingCostCalculatorClient = makeCalculatorClient({
  slug: 'ev-charging-cost-calculator',
  l10n: EvChargingCostCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'annualMiles', label: 'Annual miles', default: '12000', slider: { min: 1000, max: 40000, step: 500 } },
    { key: 'efficiency', label: 'Efficiency', suffix: 'mi/kWh', default: '3.5', slider: { min: 1, max: 6, step: 0.1 } },
    { key: 'homeRate', label: 'Home rate', suffix: '$/kWh', default: '0.17', slider: { min: 0.05, max: 0.5, step: 0.01 } },
    { key: 'publicRate', label: 'Public charging rate', suffix: '$/kWh', default: '0.45', slider: { min: 0.1, max: 1, step: 0.01 } },
    { key: 'publicShare', label: 'Public charging share', suffix: '%', default: '20', slider: { min: 0, max: 100, step: 5 } },
    { key: 'mpg', label: 'Gas car to compare', suffix: 'MPG', default: '30', slider: { min: 10, max: 60, step: 1 } },
    { key: 'gasPrice', label: 'Gas price', suffix: '$/gal', default: '3.50', slider: { min: 1, max: 8, step: 0.05 } },
  ],
  presets: [
    { label: 'Efficient sedan', values: { efficiency: '4', publicShare: '10', mpg: '35' } },
    { label: 'Large EV SUV', values: { efficiency: '2.6', publicShare: '30', mpg: '25' } },
    { label: 'Mostly public charging', values: { publicShare: '80' } },
  ],
  outputs: [
    { key: 'perMileEV', label: 'EV cost per mile', highlight: true },
    { key: 'annualEV', label: 'EV annual charging cost' },
    { key: 'perMileGas', label: 'Gas cost per mile' },
    { key: 'annualGas', label: 'Gas annual cost' },
    { key: 'annualSavings', label: 'Saved per year' },
    { key: 'kwhNeeded', label: 'Charging needed', sublabel: '≈ total kWh for the year' },
  ],
  compute: (v, locale) => {
    const miles = toNum(v.annualMiles)
    const eff = toNum(v.efficiency)
    const home = toNum(v.homeRate)
    const pub = toNum(v.publicRate)
    const pubShare = toNum(v.publicShare)
    const mpg = toNum(v.mpg)
    const gas = toNum(v.gasPrice)
    if (miles <= 0 || eff <= 0 || home < 0 || pub < 0 || pubShare < 0 || pubShare > 100 || mpg <= 0 || gas < 0) {
      return {
        perMileEV: `⚠️ ${tui('ev-charging-cost-calculator', locale, 'errInvalid', 'Enter positive miles and efficiency, non-negative rates, and a public share of 0-100')}`,
        annualEV: '—', perMileGas: '—', annualGas: '—', annualSavings: '—', kwhNeeded: '—',
      }
    }
    const share = pubShare / 100
    const blended = home * (1 - share) + pub * share
    const kwh = miles / eff
    const annualEV = kwh * blended
    const perMileGas = gas / mpg
    const annualGas = miles * perMileGas
    return {
      perMileEV: `$${fmtNum(blended / eff, 4)}`,
      annualEV: fmtUSD(annualEV, 0),
      perMileGas: `$${fmtNum(perMileGas, 4)}`,
      annualGas: fmtUSD(annualGas, 0),
      annualSavings: fmtUSD(annualGas - annualEV, 0),
      kwhNeeded: `${fmtNum(kwh, 0)} kWh`,
    }
  },
  chart: { kind: 'compare', title: 'Annual fuel cost: EV vs gas' },
  compare: (v) => {
    const miles = toNum(v.annualMiles)
    const eff = toNum(v.efficiency)
    const home = toNum(v.homeRate)
    const pub = toNum(v.publicRate)
    const share = toNum(v.publicShare) / 100
    const mpg = toNum(v.mpg)
    const gas = toNum(v.gasPrice)
    if (!(miles > 0) || !(eff > 0) || home < 0 || pub < 0 || share < 0 || share > 1 || !(mpg > 0) || gas < 0) return null
    const kwh = miles / eff
    // 段标签按工厂 cmpseg.<si> 以「行内序号」取词典:两行各只有一个段(共用
    // si=0),标签必须同名(与 trip-cost/membership 等既有双行对比图同一惯例),
    // 否则 es/de 的行 1 段会错用行 0 的段名(油费被标成"家充")。区别由行名承担。
    return {
      rows: [
        { label: 'EV charging', segments: [
          { label: 'Annual cost', value: kwh * (1 - share) * home + kwh * share * pub, color: 'var(--chart-teal)' },
        ] },
        { label: 'Gas car', segments: [
          { label: 'Annual cost', value: (miles / mpg) * gas, color: 'var(--chart-ink)' },
        ] },
      ],
      formatTotal: (n2) => fmtUSD(n2, 0),
    }
  },
  note: '⚡ Cost per mile = blended rate ÷ efficiency, blending home and public by share. $0.17 home vs $0.45+ DC fast charging is normal — every +10 points of public share visibly lifts the year. Off-peak home plans can push the mile cost down to $0.03-0.04. Gas default $3.50 ≈ EIA US regular retail average ($3.464/gal, week of Dec 7, 2026; checked 2026-12).',
})
