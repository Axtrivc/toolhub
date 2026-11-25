'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { BreadHydrationCalculatorL10n } from '@/lib/i18n/tools-l10n/bread-hydration-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'bread-hydration-calculator': BreadHydrationCalculatorL10n })

// ── 面包水合度计算器 ──
export const BreadHydrationCalculatorClient = makeCalculatorClient({
  slug: 'bread-hydration-calculator',
  l10n: BreadHydrationCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'flour', label: 'Flour', suffix: 'g', default: '500', slider: { min: 100, max: 3000, step: 50 } },
    { key: 'water', label: 'Water', suffix: 'g', default: '350', slider: { min: 50, max: 2500, step: 10 } },
    { key: 'levain', label: 'Levain / starter', suffix: 'g', default: '100', slider: { min: 0, max: 1000, step: 10 } },
    { key: 'levainHyd', label: 'Levain hydration', suffix: '%', default: '100', slider: { min: 50, max: 150, step: 5 } },
    { key: 'saltPct', label: 'Salt (baker\'s %)', suffix: '%', default: '2', slider: { min: 1, max: 3, step: 0.1 } },
  ],
  outputs: [
    { key: 'hydration', label: 'Dough hydration', highlight: true, sublabel: 'Water ÷ flour, levain excluded' },
    { key: 'effHydration', label: 'Effective hydration', sublabel: 'Counting levain flour & water' },
    { key: 'levainPct', label: 'Levain percent', sublabel: 'Levain ÷ flour' },
    { key: 'salt', label: 'Salt' },
    { key: 'doughWeight', label: 'Total dough weight' },
  ],
  compute: (v, locale) => {
    const flour = toNumStrict(v.flour)
    const water = toNumStrict(v.water)
    const levain = Math.max(0, toNum(v.levain))
    const levainHyd = toNum(v.levainHyd)
    const saltPct = toNum(v.saltPct)
    // 面粉/水未填(如草稿恢复了空 Flour):结果占位 '—',不弹错误横幅 ——
    // 用户还没操作就不该先看到报错
    if ((v.flour ?? '').trim() === '' || (v.water ?? '').trim() === '') {
      return { hydration: '—', effHydration: '—', levainPct: '—', salt: '—', doughWeight: '—' }
    }
    if (isNaN(flour) || isNaN(water) || flour <= 0 || water < 0) {
      return {
        hydration: `⚠️ ${tui('bread-hydration-calculator', locale, 'errPositive', 'Enter a positive flour weight and non-negative water')}`,
        effHydration: '—', levainPct: '—', salt: '—', doughWeight: '—',
      }
    }
    // 报错文案指向真正非法的字段:液种水合度须为 1-300%,盐量非负
    if (levainHyd <= 0 || levainHyd > 300 || saltPct < 0) {
      return {
        hydration: `⚠️ ${tui('bread-hydration-calculator', locale, 'errLevain', 'Enter a levain hydration of 1-300% and a non-negative salt %')}`,
        effHydration: '—', levainPct: '—', salt: '—', doughWeight: '—',
      }
    }
    const hyd = (water / flour) * 100
    // levain 含水:h% → 水占比 = h/(100+h),粉占比 = 100/(100+h)(整 levain 重量拆分)
    const levainWater = (levain * levainHyd) / (100 + levainHyd)
    const levainFlour = (levain * 100) / (100 + levainHyd)
    const eff = ((water + levainWater) / (flour + levainFlour)) * 100
    const salt = (flour * saltPct) / 100
    return {
      hydration: `${fmtNum(hyd, 1)}%`,
      effHydration: `${fmtNum(eff, 1)}%`,
      levainPct: `${fmtNum((levain / flour) * 100, 0)}%`,
      salt: `${fmtNum(salt, 1)} g`,
      doughWeight: `${fmtNum(flour + water + levain + salt, 0)} g`,
    }
  },
  sample: { flour: '500', water: '350', levain: '100', levainHyd: '100', saltPct: '2' },
  chart: {
    kind: 'gauge',
    title: 'Hydration class',
    valueKey: 'hydration',
    min: 40,
    // max 为函数:输入非法时返回 0(≤min),工厂据 maxVal<=min 判定不出图 ——
    // 否则错误文案里的 "0" 会被 parseNumeric 当成水合度,仪表盘画出一根假指针
    max: (v) => {
      const f = toNumStrict(v.flour)
      const w = toNumStrict(v.water)
      return isNaN(f) || f <= 0 || isNaN(w) || w < 0 ? 0 : 100
    },
    zones: [
      { upTo: 58, color: 'var(--chart-muted)', label: 'Stiff — bagels' },
      { upTo: 68, color: 'var(--chart-coral)', label: 'Standard loaf' },
      { upTo: 78, color: 'var(--chart-teal)', label: 'High — artisan' },
      { upTo: 100, color: 'var(--chart-coral)', label: 'Very high — ciabatta' },
    ],
    formatValue: (n) => `${n.toFixed(1)}%`,
  },
  note: "🥖 Baker's percentages always put flour at 100%. Higher hydration opens the crumb but makes dough slack — 70% is a friendly sandwich loaf, 80%+ wants stretch-and-folds. A 100%-hydration levain raises effective hydration as it grows in the dough.",
})
