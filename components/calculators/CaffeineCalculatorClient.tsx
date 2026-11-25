'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { CaffeineCalculatorL10n } from '@/lib/i18n/tools-l10n/caffeine-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'caffeine-calculator': CaffeineCalculatorL10n })

// ── 咖啡因体内残留 ──
export const CaffeineCalculatorClient = makeCalculatorClient({
  slug: 'caffeine-calculator',
  l10n: CaffeineCalculatorL10n,
  // 3 个非敏感数值输入,"这个时间喝咖啡还睡得着吗"场景适合分享(B3)
  urlState: true,
  inputs: [
    { key: 'mg', label: 'Caffeine consumed', suffix: 'mg', default: '200', slider: { min: 25, max: 600, step: 25 } },
    { key: 'hoursAgo', label: 'Hours since drinking it', suffix: 'h', default: '3', slider: { min: 0, max: 12, step: 0.5 } },
    { key: 'bedtimeIn', label: 'Hours until bed', suffix: 'h', default: '8', slider: { min: 0, max: 16, step: 0.5 } },
  ],
  outputs: [
    { key: 'now', label: 'In your system now', highlight: true },
    { key: 'atBed', label: 'At bedtime' },
    { key: 'halfLifeLeft', label: 'Half-lives elapsed' },
    { key: 'advice', label: 'Sleep impact' },
  ],
  compute: (v, locale) => {
    const mg = toNumStrict(v.mg)
    const hoursAgo = toNum(v.hoursAgo)
    const bedIn = toNum(v.bedtimeIn)
    if (isNaN(mg) || mg < 0 || hoursAgo < 0 || bedIn < 0) {
      return { now: `⚠️ ${tui('caffeine-calculator', locale, 'errNonNegative', 'Values cannot be negative')}`, atBed: '—', halfLifeLeft: '—', advice: '—' }
    }
    // 平均半衰期 ~5 小时(个体 3-7h)
    const nowMg = mg * Math.pow(0.5, hoursAgo / 5)
    // 睡前残留从"饮用时刻"起累计衰减 hoursAgo + bedIn 小时
    // (曾漏掉 hoursAgo:bedtimeIn=0 时 atBed 会显示摄入量而非当前残留)
    const bedMg = mg * Math.pow(0.5, (hoursAgo + bedIn) / 5)
    const advice =
      bedMg >= 100 ? tui('caffeine-calculator', locale, 'advice.high', 'Likely to disturb sleep — consider cutting this dose next time')
      : bedMg >= 50 ? tui('caffeine-calculator', locale, 'advice.mid', 'Borderline: sensitive sleepers may feel it')
      : tui('caffeine-calculator', locale, 'advice.low', 'Low enough for most people to sleep normally')
    return {
      now: `${fmtNum(nowMg, 0)} mg`,
      atBed: `${fmtNum(bedMg, 0)} mg`,
      halfLifeLeft: `${fmtNum(hoursAgo / 5, 1)} ${tui('caffeine-calculator', locale, 'unit.halfLives', 'half-lives')}`,
      advice,
    }
  },
  chart: {
    kind: 'gauge',
    title: 'Caffeine in your system now',
    valueKey: 'now',
    min: 0,
    max: 600,
    zones: [
      { upTo: 100, color: 'var(--chart-teal)', label: 'Light' },
      { upTo: 200, color: 'var(--chart-tan)', label: 'Moderate' },
      { upTo: 400, color: 'var(--chart-coral)', label: 'High' },
      { upTo: 600, color: 'var(--chart-ink)', label: 'Very high' },
    ],
    formatValue: (n) => `${Math.round(n)} mg`,
  },
  note: '☕ Half-life averages ~5 hours but ranges 3-7 (smokers clear faster, oral contraceptives slower). Coffee ≈95 mg/cup, tea ≈47, cola ≈34, energy drinks ≈80-300. Sensitivity varies widely by genetics (CYP1A2).',
})
