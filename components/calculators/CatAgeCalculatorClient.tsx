'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { CatAgeCalculatorL10n } from '@/lib/i18n/tools-l10n/cat-age-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'cat-age-calculator': CatAgeCalculatorL10n })

// ─────────────────────────────────────────────
// Cat Age Calculator(猫龄 → 人类等效,15/24/+4 曲线)
// ─────────────────────────────────────────────
// 生命阶段 l10n 表:[tui key, 英文回退](与 cat-age bundle 的 stage.* 对应)
const CAT_STAGE_L10N: [string, string][] = [
  ['stage.kitten', 'Kitten'],
  ['stage.youngAdult', 'Young adult'],
  ['stage.matureAdult', 'Mature adult'],
  ['stage.senior', 'Senior'],
  ['stage.superSenior', 'Super senior'],
]

/** 下一生命阶段:[到龄年龄, 阶段 key(与 CAT_STAGE_L10N 对应,阈值与 stageIdx 对齐 1/7/11/15)] */
const CAT_NEXT_STAGE: [number, string][] = [
  [1, 'stage.youngAdult'],
  [7, 'stage.matureAdult'],
  [11, 'stage.senior'],
  [15, 'stage.superSenior'],
]

export const CatAgeCalculatorClient = makeCalculatorClient({
  slug: 'cat-age-calculator',
  l10n: CatAgeCalculatorL10n,
  urlState: true,
  sample: { catAge: '5' },
  inputs: [
    { key: 'catAge', label: 'Cat\'s age', suffix: 'years', default: '5', slider: { min: 0, max: 25, step: 0.5 } },
  ],
  outputs: [
    { key: 'humanAge', label: 'Human-equivalent age', highlight: true },
    { key: 'lifeStage', label: 'Life stage' },
    { key: 'nextStage', label: 'Next life stage' },
    { key: 'mythNote', label: 'About the ×7 rule' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('cat-age-calculator', locale, key, fb)
    const age = toNumStrict(v.catAge)
    if (Number.isNaN(age) || age < 0 || age > 25) {
      return {
        humanAge: `⚠️ ${T('errInvalidAge', 'Enter an age between 0 and 25 years')}`,
        lifeStage: '—', nextStage: '—', mythNote: '—',
      }
    }
    // 兽医共识曲线:第 1 年 ≈ 15 人岁,第 2 年 +9,之后每年 +4(与体型无关)
    const human = age <= 1 ? age * 15 : age <= 2 ? 15 + (age - 1) * 9 : 24 + (age - 2) * 4
    const stageIdx = age < 1 ? 0 : age < 7 ? 1 : age < 11 ? 2 : age < 15 ? 3 : 4
    // 下一阶段与到龄年龄(≥15 岁已是最后阶段);结果卡第 4 格,
    // 兼补齐 2 列网格尾行空位
    const nextTh = CAT_NEXT_STAGE.find(([th]) => age < th)
    const nextStage = nextTh
      ? T('nextStageAt', '{stage} at age {n}')
          .replace('{stage}', T(nextTh[1], CAT_STAGE_L10N.find(([k]) => k === nextTh[1])![1]))
          .replace('{n}', String(nextTh[0]))
      : T('stageFinal', 'Final stage')
    return {
      humanAge: `${fmtNum(human, 0)} ${T('unit.humanYears', 'human years')}`,
      lifeStage: T(CAT_STAGE_L10N[stageIdx][0], CAT_STAGE_L10N[stageIdx][1]),
      nextStage,
      mythNote: T('myth', 'The ×7 rule ignores maturation pace'),
    }
  },
  chart: {
    kind: 'gauge',
    title: 'Life stage',
    valueKey: 'humanAge',
    min: 0,
    max: (v) => {
      // 与 compute 同一口径判无效:返回 NaN 让工厂隐藏仪表,避免错误卡
      // 下方出现一根停在 0、区间带照常显示的"假"仪表
      const age = toNumStrict(v.catAge)
      if (Number.isNaN(age) || age < 0 || age > 25) return NaN
      const human = age <= 1 ? age * 15 : age <= 2 ? 15 + (age - 1) * 9 : 24 + (age - 2) * 4
      return Math.max(96, human + 8)
    },
    zones: [
      // 与 compute 的 stageIdx 阈值对齐(人年边界 = 15/24/+4 曲线在猫 1/7/11/15 岁处的取值):
      // 幼猫 <1 岁(human 15),青年 <7 岁(human 44),壮年 <11 岁(human 60),老年 <15 岁(human 76)
      { upTo: 15, color: 'var(--chart-coral)', label: 'Kitten' },
      { upTo: 44, color: 'var(--chart-teal)', label: 'Young adult' },
      { upTo: 60, color: 'var(--chart-coral)', label: 'Mature adult' },
      { upTo: 76, color: 'var(--chart-rust)', label: 'Senior' },
      { upTo: 96, color: 'var(--chart-muted)', label: 'Super senior' },
    ],
    formatValue: (n) => `${Math.round(n)} yr`,
  },
  note: '🐱 A 1-year-old cat is ~15 in human years, 2 maps to 24, and each year after adds 4 — unlike dogs, the curve barely depends on breed. Indoor cats routinely reach 15-20 (about 76-96 human years).',
})
