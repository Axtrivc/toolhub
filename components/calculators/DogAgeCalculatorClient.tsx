'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { tui } from '@/lib/i18n/tool-l10n-accessors/calculators/batch11Calculators'
import { DogAgeCalculatorL10n } from '@/lib/i18n/tools-l10n/dog-age-calculator'

// ── 狗龄换算(AVMA 尺寸分段曲线)──
// 生命阶段 l10n 表:[tui key, 英文回退](key 与 dog-age bundle 的 stage.* 对应)
const DOG_STAGE_L10N: [string, string][] = [
  ['stage.puppy', 'Puppy'],
  ['stage.junior', 'Junior'],
  ['stage.adult', 'Adult (prime)'],
  ['stage.mature', 'Mature'],
  ['stage.senior', 'Senior'],
]

export const DogAgeCalculatorClient = makeCalculatorClient({
  slug: 'dog-age-calculator',
  l10n: DogAgeCalculatorL10n,
  // 2 个输入、强分享属性(晒自家狗的换算结果),无隐私字段(B3)
  urlState: true,
  inputs: [
    { key: 'dogAge', label: 'Dog\'s age', suffix: 'years', default: '5', slider: { min: 0, max: 20, step: 0.5 } },
    { key: 'size', label: 'Breed size', default: 'medium', options: [
      { label: 'Small (< 9 kg / 20 lb)', value: 'small' },
      { label: 'Medium (9-23 kg)', value: 'medium' },
      { label: 'Large (> 23 kg / 50 lb)', value: 'large' },
    ]},
  ],
  outputs: [
    { key: 'humanAge', label: 'Rough human-equivalent age', highlight: true },
    { key: 'lifeStage', label: 'Life stage' },
    { key: 'mythNote', label: 'About the ×7 rule' },
  ],
  compute: (v, locale) => {
    const dogAge = toNum(v.dogAge)
    if (dogAge < 0 || dogAge > 30) {
      return { humanAge: `⚠️ ${tui('dog-age-calculator', locale, 'errInvalidAge', 'Enter an age between 0 and 30 years')}`, lifeStage: '—', mythNote: '—' }
    }
    // AVMA 共识曲线:第一年 ≈ 15 人岁,第二年 +9,之后小型每年 +4,中型 +5,大型 +6-7
    let human: number
    if (dogAge <= 1) human = dogAge * 15
    else if (dogAge <= 2) human = 15 + (dogAge - 1) * 9
    else {
      const perYear = v.size === 'small' ? 4 : v.size === 'large' ? 6.5 : 5
      human = 24 + (dogAge - 2) * perYear
    }
    // 生命阶段按区间选 index;文案走 tui(英文回退 = 原直出串,SSR/en 恒英文)
    const stageIdx =
      dogAge < 1 ? 0 :
      dogAge < 2 ? 1 :
      human < 40 ? 2 :
      human < 55 ? 3 : 4
    const stage = tui('dog-age-calculator', locale, DOG_STAGE_L10N[stageIdx][0], DOG_STAGE_L10N[stageIdx][1])
    return {
      humanAge: `${fmtNum(human, 0)} ${tui('dog-age-calculator', locale, 'unit.humanYears', 'human years')}`,
      lifeStage: stage,
      mythNote: tui('dog-age-calculator', locale, 'myth', 'The ×7 rule ignores maturation pace'),
    }
  },
  chart: {
    kind: 'gauge',
    title: 'Life stage',
    valueKey: 'humanAge',
    min: 0,
    max: 80,
    zones: [
      { upTo: 15, color: 'var(--chart-ink)', label: 'Puppy' },
      { upTo: 24, color: 'var(--chart-amber)', label: 'Junior' },
      { upTo: 40, color: 'var(--chart-teal)', label: 'Adult (prime)' },
      // 55 与 compute 的 stageIdx 阈值(human >= 55 → Senior)对齐;
      // 曾为 56:human=55 时文字标 Senior 而表盘仍落在 Mature 区
      { upTo: 55, color: 'var(--chart-coral)', label: 'Mature' },
      { upTo: 80, color: 'var(--chart-rust)', label: 'Senior' },
    ],
    formatValue: (n) => `${Math.round(n)} yr`,
  },
  note: '🐶 First-year dogs hit teenager-level maturity (~15 human years) and are adult by two — impossible under ×7. Large breeds age faster after that and reach senior status years earlier than toys.',
})
