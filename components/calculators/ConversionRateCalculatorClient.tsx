'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { ConversionRateCalculatorL10n } from '@/lib/i18n/tools-l10n/conversion-rate-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'conversion-rate-calculator': ConversionRateCalculatorL10n })

// ───────────────────────────────────────────
// Conversion Rate Calculator(转化率、CPA、提升 X% 反推)
// rate = conv / visitors;目标提升 X% → 需要的额外转化与等效额外流量。
// ───────────────────────────────────────────
export const ConversionRateCalculatorClient = makeCalculatorClient({
  slug: 'conversion-rate-calculator',
  l10n: ConversionRateCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'visitors', label: 'Visitors (or sessions)', default: '5000', slider: { min: 10, max: 200000, step: 10 } },
    { key: 'conversions', label: 'Conversions', default: '120', slider: { min: 0, max: 20000, step: 5 } },
    { key: 'spend', label: 'Total spend (optional)', suffix: '$', default: '600', slider: { min: 0, max: 50000, step: 10 } },
    { key: 'liftPct', label: 'Target conversion lift', suffix: '%', default: '20', slider: { min: 0, max: 200, step: 5 } },
  ],
  presets: [
    { label: 'E-commerce typical (~2.5%)', values: { visitors: '5000', conversions: '125', spend: '750' } },
    { label: 'Paid search (~3.5%)', values: { visitors: '5000', conversions: '175', spend: '1050' } },
    { label: 'Strong landing page (~8%)', values: { visitors: '5000', conversions: '400', spend: '1600' } },
  ],
  outputs: [
    { key: 'convRate', label: 'Conversion rate', highlight: true },
    { key: 'cpa', label: 'Cost per acquisition (CPA)' },
    { key: 'newTarget', label: 'Conversions needed at target' },
    { key: 'extraConversions', label: 'Extra conversions needed' },
    { key: 'extraVisitors', label: 'Extra visitors (same rate)' },
    { key: 'newCpa', label: 'CPA after the lift' },
  ],
  compute: (v, locale) => {
    const vis = toNumStrict(v.visitors)
    const con = toNum(v.conversions)
    const spend = toNum(v.spend)
    const lift = toNum(v.liftPct)
    if (isNaN(vis) || vis <= 0) {
      return { convRate: `⚠️ ${tui('conversion-rate-calculator', locale, 'errVisitors', 'Enter a valid visitor count')}`, cpa: '—', newTarget: '—', extraConversions: '—', extraVisitors: '—', newCpa: '—' }
    }
    if (con < 0 || con > vis) {
      return { convRate: `⚠️ ${tui('conversion-rate-calculator', locale, 'errConversions', 'Conversions cannot exceed visitors')}`, cpa: '—', newTarget: '—', extraConversions: '—', extraVisitors: '—', newCpa: '—' }
    }
    if (spend < 0 || lift < 0 || isNaN(spend) || isNaN(lift)) {
      return { convRate: `⚠️ ${tui('conversion-rate-calculator', locale, 'errNonNegative', 'Spend and lift target cannot be negative')}`, cpa: '—', newTarget: '—', extraConversions: '—', extraVisitors: '—', newCpa: '—' }
    }
    const rate = con / vis
    const target = Math.min(vis, Math.ceil(con * (1 + lift / 100)))
    const extraCon = target - con
    const extraVis = rate > 0 ? Math.ceil(extraCon / rate) : 0
    return {
      convRate: `${fmtNum(rate * 100, 2)}%`,
      cpa: con > 0 && spend > 0 ? fmtUSD(spend / con) : '—',
      newTarget: `${target.toLocaleString('en-US')}`,
      extraConversions: `+${extraCon.toLocaleString('en-US')}`,
      extraVisitors: `+${extraVis.toLocaleString('en-US')}`,
      newCpa: target > 0 && spend > 0 ? fmtUSD(spend / target) : '—',
    }
  },
  chart: { kind: 'compare', title: 'Now vs target conversions' },
  compare: (v) => {
    const vis = toNum(v.visitors)
    const con = toNum(v.conversions)
    const lift = toNum(v.liftPct)
    if (!(vis > 0) || con < 0 || con > vis || !(lift >= 0)) return null
    const target = Math.min(vis, Math.ceil(con * (1 + lift / 100)))
    // 未转化段用 slate-500:转化率低时该段几乎占满条宽,行尾总值会以白字
    // 压在段上(StackedCompareChart inside 分支)——浅灰 #cbd5e1/#e2e8f0 上
    // 白字不可读,且暗色模式下过亮;#64748b 与 amazon 工具中性段一致
    return {
      rows: [
        { label: 'Now', segments: [
          { label: 'Converted', value: con, color: 'var(--chart-teal)' },
          { label: 'Did not convert', value: vis - con, color: 'var(--chart-muted)' },
        ] },
        { label: 'Target', segments: [
          { label: 'Converted', value: target, color: 'var(--chart-coral)' },
          { label: 'Did not convert', value: Math.max(0, vis - target), color: 'var(--chart-muted)' },
        ] },
      ],
      formatTotal: (n) => fmtNum(n, 0),
    }
  },
  note: '📈 Typical e-commerce converts 2-3%; strong landing pages clear 5-10%. The two levers are interchangeable mathematically (+20% rate ≈ +20% traffic) but not in cost — rate gains compound on ad spend you already pay.',
})
