'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { toNumStrict } from '@/lib/format'
import { ChineseZodiacCalculatorL10n } from '@/lib/i18n/tools-l10n/chinese-zodiac-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'chinese-zodiac-calculator': ChineseZodiacCalculatorL10n })

// ─────────────────────────────────────────────
// Chinese Zodiac Calculator(生肖 + 五行 + 阴阳,立春口径)
// ─────────────────────────────────────────────
const ZODIAC_ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig']

const ANIMAL_DISPLAY: Record<string, string> = {
  rat: 'Rat', ox: 'Ox', tiger: 'Tiger', rabbit: 'Rabbit', dragon: 'Dragon', snake: 'Snake',
  horse: 'Horse', goat: 'Goat', monkey: 'Monkey', rooster: 'Rooster', dog: 'Dog', pig: 'Pig',
}

const ELEMENT_KEYS = ['wood', 'fire', 'earth', 'metal', 'water']

const ELEMENT_DISPLAY: Record<string, string> = { wood: 'Wood', fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water' }

export const ChineseZodiacCalculatorClient = makeCalculatorClient({
  slug: 'chinese-zodiac-calculator',
  l10n: ChineseZodiacCalculatorL10n,
  urlState: true,
  sample: { year: '1990', edge: 'after' },
  presets: [
    { label: '1990 (Horse)', values: { year: '1990', edge: 'after' } },
    { label: '2000 (Dragon)', values: { year: '2000', edge: 'after' } },
    { label: 'Born Jan 2000?', values: { year: '2000', edge: 'before' } },
  ],
  inputs: [
    { key: 'year', label: 'Birth year', default: '1990', slider: { min: 1924, max: 2031, step: 1 } },
    { key: 'edge', label: 'Birthday vs Lichun (≈Feb 4)', default: 'after', options: [
      // ≤3 段的分段控件在 375px 下每段仅 ~79px 文本宽(实测 scrollWidth),
      // 长句必被省略号截断;完整语境由字段标签(Lichun ≈Feb 4)与 edgeNote
      // 结果行承接,这里只留实测放得下的短词(各语种均经 DOM 测量验证)
      { label: 'After', value: 'after' },
      { label: 'Before', value: 'before' },
      { label: 'Not sure', value: 'unknown' },
    ]},
  ],
  outputs: [
    { key: 'animal', label: 'Your zodiac animal', highlight: true },
    { key: 'element', label: 'Element & yin-yang' },
    { key: 'yinYang', label: 'Yin / Yang' },
    { key: 'cyclePos', label: 'Cycle position', sublabel: '60-year cycle' },
    { key: 'cycleYears', label: 'Your zodiac years' },
    { key: 'edgeNote', label: 'Year applied' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('chinese-zodiac-calculator', locale, key, fb)
    const year = Math.round(toNumStrict(v.year))
    if (!Number.isInteger(year) || year < 1924 || year > 2031) {
      return {
        animal: `⚠️ ${T('errInvalidYear', 'Enter a year between 1924 and 2031')}`,
        element: '—', yinYang: '—', cycleYears: '—', edgeNote: '—', cyclePos: '—',
      }
    }
    // 生肖年自立春(2/3-2/5)起算:立春前出生属上一年(八字口径)
    const effYear = v.edge === 'before' ? year - 1 : year
    const idx = ((effYear - 4) % 12 + 12) % 12
    const elIdx = ((effYear - 4) % 10 + 10) % 10
    // 60 年甲子周期里的位置(12 动物 × 5 对阴阳五行,1984 年木鼠为第 1 年);
    // 兼补齐 3 列结果网格的尾行空位
    const cyclePos = T('cyclePos', 'Year {n} of 60').replace('{n}', String(((effYear - 4) % 60 + 60) % 60 + 1))
    const animalKey = ZODIAC_ANIMALS[idx]
    const elementKey = ELEMENT_KEYS[Math.floor(elIdx / 2)]
    const yang = elIdx % 2 === 0
    // 本命年:同生肖年份(取 1924-2039 内全部,年份模 12 同余)
    const years: number[] = []
    for (let y = 1924; y <= 2039; y++) {
      if (((y - 4) % 12 + 12) % 12 === idx) years.push(y)
    }
    const edgeNote = v.edge === 'before'
      ? T('edgePrev', 'Born before Lichun: the year {year} (previous year) applies').replace('{year}', String(effYear))
      : v.edge === 'unknown'
        ? T('edgeAssumed', 'Computed with calendar year {year}; a January-early-February birth may belong to the previous animal').replace('{year}', String(year))
        : T('edgeNext', 'Born on/after Lichun: the year {year} applies').replace('{year}', String(effYear))
    return {
      animal: T(`animal.${animalKey}`, ANIMAL_DISPLAY[animalKey]),
      element: `${T(yang ? 'yang' : 'yin', yang ? 'Yang' : 'Yin')} ${T(`element.${elementKey}`, ELEMENT_DISPLAY[elementKey])}`,
      yinYang: T(yang ? 'yang' : 'yin', yang ? 'Yang' : 'Yin'),
      cyclePos,
      cycleYears: years.join(' · '),
      edgeNote,
    }
  },
  note: '🏮 The zodiac year turns at Lichun (Start of Spring, Feb 3-5) in the solar-term tradition — not January 1, and not always Lunar New Year. Born in January or early February? Your animal may be the previous year\'s. The full cycle is 60 years: 12 animals × the yin-yang pairs of 5 elements.',
})
