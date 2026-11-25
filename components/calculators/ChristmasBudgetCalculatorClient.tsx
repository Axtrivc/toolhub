'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { ChristmasBudgetCalculatorL10n } from '@/lib/i18n/tools-l10n/christmas-budget-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'christmas-budget-calculator': ChristmasBudgetCalculatorL10n })

// ── 圣诞/节日预算分配器 ──
export const ChristmasBudgetCalculatorClient = makeCalculatorClient({
  slug: 'christmas-budget-calculator',
  l10n: ChristmasBudgetCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'total', label: 'Total holiday budget', suffix: '$', default: '800', slider: { min: 100, max: 10000, step: 50 } },
    { key: 'family', label: 'Family members', default: '5', slider: { min: 0, max: 30, step: 1 } },
    { key: 'friends', label: 'Friends', default: '6', slider: { min: 0, max: 30, step: 1 } },
    { key: 'coworkers', label: 'Coworkers', default: '4', slider: { min: 0, max: 30, step: 1 } },
  ],
  presets: [
    { label: 'Tight year', values: { total: '400' } },
    { label: 'Typical year', values: { total: '800' } },
    { label: 'Big family', values: { total: '1500', family: '10', friends: '6', coworkers: '3' } },
  ],
  outputs: [
    { key: 'giftPool', label: 'Gift pool (70%)', highlight: true, sublabel: 'Family 60% / friends 30% / coworkers 10%' },
    { key: 'perFamily', label: 'Per family member' },
    { key: 'perFriend', label: 'Per friend' },
    { key: 'perCoworker', label: 'Per coworker' },
    { key: 'decor', label: 'Decorations (15%)' },
    { key: 'food', label: 'Food & hosting (15%)' },
  ],
  compute: (v, locale) => {
    const total = toNumStrict(v.total)
    const family = Math.max(0, Math.round(toNum(v.family)))
    const friends = Math.max(0, Math.round(toNum(v.friends)))
    const coworkers = Math.max(0, Math.round(toNum(v.coworkers)))
    if (isNaN(total) || total < 0) {
      return {
        giftPool: `⚠️ ${tui('christmas-budget-calculator', locale, 'errInvalid', 'Enter a non-negative budget and counts')}`,
        perFamily: '—', perFriend: '—', perCoworker: '—', decor: '—', food: '—',
      }
    }
    // 礼物 70%,内部按 家人 60% / 朋友 30% / 同事 10% 加权;装饰 15%、餐饮 15%
    const gifts = total * 0.7
    const per = (share: number, count: number) => (count > 0 ? fmtUSD((gifts * share) / count) : '—')
    return {
      giftPool: fmtUSD(gifts, 0),
      perFamily: per(0.6, family),
      perFriend: per(0.3, friends),
      perCoworker: per(0.1, coworkers),
      decor: fmtUSD(total * 0.15, 0),
      food: fmtUSD(total * 0.15, 0),
    }
  },
  chart: {
    title: 'Holiday budget breakdown',
    slices: [
      { valueKey: 'giftPool', label: 'Gifts 70%', color: 'var(--chart-ink)' },
      { valueKey: 'decor', label: 'Decorations 15%', color: 'var(--chart-teal)' },
      { valueKey: 'food', label: 'Food & hosting 15%', color: 'var(--chart-amber)' },
    ],
    centerLabel: 'Total',
  },
  note: '🎄 Typical split is 70/15/15 (gifts/decor/food), with the gift pool weighted 60/30/10 across family, friends, and coworkers. The hard part is execution: put the per-person numbers on your shopping list — last-week add-ons are what blow the budget.',
})
