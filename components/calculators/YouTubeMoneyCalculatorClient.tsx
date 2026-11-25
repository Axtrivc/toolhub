'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { YouTubeMoneyCalculatorL10n } from '@/lib/i18n/tools-l10n/youtube-money-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'youtube-money-calculator': YouTubeMoneyCalculatorL10n })

// ───────────────────────────────────────────
// YouTube Money Calculator(月观看 × RPM 区间)
// 月收入 = 月观看 / 1000 × RPM;RPM 已含 YouTube 45% 分成。
// ───────────────────────────────────────────
export const YouTubeMoneyCalculatorClient = makeCalculatorClient({
  slug: 'youtube-money-calculator',
  l10n: YouTubeMoneyCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'monthlyViews', label: 'Monthly views', default: '100000', slider: { min: 1000, max: 2000000, step: 1000 } },
    { key: 'rpmLow', label: 'RPM — conservative', suffix: '$', default: '2', slider: { min: 0.1, max: 60, step: 0.1 } },
    { key: 'rpmTypical', label: 'RPM — typical', suffix: '$', default: '4', slider: { min: 0.1, max: 60, step: 0.1 } },
    { key: 'rpmHigh', label: 'RPM — optimistic', suffix: '$', default: '8', slider: { min: 0.1, max: 60, step: 0.1 } },
  ],
  outputs: [
    { key: 'monthlyLow', label: 'Monthly (conservative)' },
    { key: 'monthlyTypical', label: 'Monthly (typical)', highlight: true },
    { key: 'monthlyHigh', label: 'Monthly (optimistic)' },
    { key: 'yearlyLow', label: 'Yearly (conservative)' },
    { key: 'yearlyTypical', label: 'Yearly (typical)' },
    { key: 'yearlyHigh', label: 'Yearly (optimistic)' },
  ],
  compute: (v, locale) => {
    const views = toNumStrict(v.monthlyViews)
    const lo = toNum(v.rpmLow)
    const mid = toNum(v.rpmTypical)
    const hi = toNum(v.rpmHigh)
    if (isNaN(views) || views <= 0) {
      return { monthlyLow: '—', monthlyTypical: `⚠️ ${tui('youtube-money-calculator', locale, 'errViews', 'Enter a valid view count')}`, monthlyHigh: '—', yearlyLow: '—', yearlyTypical: '—', yearlyHigh: '—' }
    }
    if (lo < 0 || mid < 0 || hi < 0 || isNaN(lo) || isNaN(mid) || isNaN(hi)) {
      return { monthlyLow: '—', monthlyTypical: `⚠️ ${tui('youtube-money-calculator', locale, 'errRpm', 'RPM values cannot be negative')}`, monthlyHigh: '—', yearlyLow: '—', yearlyTypical: '—', yearlyHigh: '—' }
    }
    const k = views / 1000
    const m = (r: number) => k * r
    return {
      // 月收入保留分位(小额场景需要);年收入已在 4-6 位数量级,
      // ".00" 只是噪声,与 mortgage/compound-interest 的大额口径一致取 0 位
      monthlyLow: fmtUSD(m(lo)),
      monthlyTypical: fmtUSD(m(mid)),
      monthlyHigh: fmtUSD(m(hi)),
      yearlyLow: fmtUSD(m(lo) * 12, 0),
      yearlyTypical: fmtUSD(m(mid) * 12, 0),
      yearlyHigh: fmtUSD(m(hi) * 12, 0),
    }
  },
  presets: [
    { label: 'Vlogs & entertainment', values: { rpmLow: '2', rpmTypical: '4', rpmHigh: '7' } },
    { label: 'Tech reviews', values: { rpmLow: '4', rpmTypical: '8', rpmHigh: '15' } },
    { label: 'Personal finance', values: { rpmLow: '8', rpmTypical: '14', rpmHigh: '25' } },
    { label: 'Gaming', values: { rpmLow: '1.5', rpmTypical: '3', rpmHigh: '6' } },
  ],
  chart: { kind: 'compare', title: 'Monthly revenue scenarios' },
  compare: (v) => {
    const views = toNum(v.monthlyViews)
    const lo = toNum(v.rpmLow)
    const mid = toNum(v.rpmTypical)
    const hi = toNum(v.rpmHigh)
    if (!(views > 0) || lo < 0 || mid < 0 || hi < 0) return null
    const k = views / 1000
    return {
      rows: [
        { label: 'Conservative', segments: [{ label: 'AdSense', value: k * lo, color: 'var(--chart-muted)' }] },
        { label: 'Typical', segments: [{ label: 'AdSense', value: k * mid, color: 'var(--chart-coral)' }] },
        { label: 'Optimistic', segments: [{ label: 'AdSense', value: k * hi, color: 'var(--chart-teal)' }] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '📺 RPM is revenue per 1,000 views after YouTube keeps its 45% — long-form finance and tech content clear $8-15, gaming and Shorts far less ($0.05-0.15 RPM). Sponsorships, memberships, and Super Chat usually out-earn AdSense once you pass ~100k views/month.',
})
