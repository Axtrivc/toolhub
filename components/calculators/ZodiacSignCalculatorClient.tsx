'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { toNum } from '@/lib/format'
import { ZodiacSignCalculatorL10n } from '@/lib/i18n/tools-l10n/zodiac-sign-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'zodiac-sign-calculator': ZodiacSignCalculatorL10n })

// ─────────────────────────────────────────────
// Zodiac Sign Calculator(西方星座 + 属性)
// ─────────────────────────────────────────────
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

const CUM_DAYS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]

/** 星座起始日(积日,平年口径;闰年只影响 2/29 之后 ±1 天,星座判定不受影响) */
const ZODIAC_THRESHOLDS: { doy: number; key: string }[] = [
  { doy: 20, key: 'aquarius' }, { doy: 50, key: 'pisces' }, { doy: 80, key: 'aries' },
  { doy: 110, key: 'taurus' }, { doy: 141, key: 'gemini' }, { doy: 172, key: 'cancer' },
  { doy: 204, key: 'leo' }, { doy: 235, key: 'virgo' }, { doy: 266, key: 'libra' },
  { doy: 296, key: 'scorpio' }, { doy: 326, key: 'sagittarius' }, { doy: 356, key: 'capricorn' },
]

const ZODIAC_META: Record<string, { display: string; dates: string; element: string; modality: string; positive: boolean }> = {
  aries: { display: 'Aries', dates: 'Mar 21 – Apr 19', element: 'fire', modality: 'cardinal', positive: true },
  taurus: { display: 'Taurus', dates: 'Apr 20 – May 20', element: 'earth', modality: 'fixed', positive: false },
  gemini: { display: 'Gemini', dates: 'May 21 – Jun 20', element: 'air', modality: 'mutable', positive: true },
  cancer: { display: 'Cancer', dates: 'Jun 21 – Jul 22', element: 'water', modality: 'cardinal', positive: false },
  leo: { display: 'Leo', dates: 'Jul 23 – Aug 22', element: 'fire', modality: 'fixed', positive: true },
  virgo: { display: 'Virgo', dates: 'Aug 23 – Sep 22', element: 'earth', modality: 'mutable', positive: false },
  libra: { display: 'Libra', dates: 'Sep 23 – Oct 22', element: 'air', modality: 'cardinal', positive: true },
  scorpio: { display: 'Scorpio', dates: 'Oct 23 – Nov 21', element: 'water', modality: 'fixed', positive: false },
  sagittarius: { display: 'Sagittarius', dates: 'Nov 22 – Dec 21', element: 'fire', modality: 'mutable', positive: true },
  capricorn: { display: 'Capricorn', dates: 'Dec 22 – Jan 19', element: 'earth', modality: 'cardinal', positive: false },
  aquarius: { display: 'Aquarius', dates: 'Jan 20 – Feb 18', element: 'air', modality: 'fixed', positive: true },
  pisces: { display: 'Pisces', dates: 'Feb 19 – Mar 20', element: 'water', modality: 'mutable', positive: false },
}

/** 属性 l10n 表(与 zodiac-sign bundle 的 sign./element./modality./polarity. 键对应) */
const ELEMENT_L10N: Record<string, [string, string]> = {
  fire: ['element.fire', 'Fire'], earth: ['element.earth', 'Earth'], air: ['element.air', 'Air'], water: ['element.water', 'Water'],
}

const MODALITY_L10N: Record<string, [string, string]> = {
  cardinal: ['modality.cardinal', 'Cardinal'], fixed: ['modality.fixed', 'Fixed'], mutable: ['modality.mutable', 'Mutable'],
}

export const ZodiacSignCalculatorClient = makeCalculatorClient({
  slug: 'zodiac-sign-calculator',
  l10n: ZodiacSignCalculatorL10n,
  urlState: true,
  sample: { month: '3', day: '21' },
  presets: [
    { label: 'Mar 21 (Aries start)', values: { month: '3', day: '21' } },
    { label: 'Aug 1 (Leo)', values: { month: '8', day: '1' } },
    { label: 'Dec 25 (Capricorn)', values: { month: '12', day: '25' } },
  ],
  inputs: [
    { key: 'month', label: 'Birth month', default: '3', options: [
      { label: 'January', value: '1' }, { label: 'February', value: '2' }, { label: 'March', value: '3' },
      { label: 'April', value: '4' }, { label: 'May', value: '5' }, { label: 'June', value: '6' },
      { label: 'July', value: '7' }, { label: 'August', value: '8' }, { label: 'September', value: '9' },
      { label: 'October', value: '10' }, { label: 'November', value: '11' }, { label: 'December', value: '12' },
    ]},
    { key: 'day', label: 'Birth day', default: '21', slider: { min: 1, max: 31, step: 1 } },
  ],
  outputs: [
    { key: 'sign', label: 'Your sign', highlight: true },
    { key: 'dates', label: 'Date range' },
    { key: 'element', label: 'Element' },
    { key: 'modality', label: 'Modality' },
    { key: 'polarity', label: 'Polarity' },
    { key: 'cusp', label: 'Cusp' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('zodiac-sign-calculator', locale, key, fb)
    const month = Math.round(toNum(v.month))
    const day = Math.round(toNum(v.day))
    const err = `⚠️ ${T('errInvalidDay', 'That day does not exist in that month (February has at most 29)')}`
    if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1) {
      return { sign: err, dates: '—', element: '—', modality: '—', polarity: '—', cusp: '—' }
    }
    // 2 月允许 29 日(闰年生日);小月 31 日不存在
    const maxDay = month === 2 ? 29 : MONTH_LENGTHS[month - 1]
    if (day > maxDay) {
      return { sign: err, dates: '—', element: '—', modality: '—', polarity: '—', cusp: '—' }
    }
    const doy = CUM_DAYS[month - 1] + day
    // 积日落在最后一个 ≤ doy 的阈值星座;doy < 20(Jan 1-19)属摩羯
    let key = 'capricorn'
    for (const th of ZODIAC_THRESHOLDS) {
      if (doy >= th.doy) key = th.key
    }
    const meta = ZODIAC_META[key]
    // 交界判定:与任一分界日相差 ≤1 天 → 提示两星座交界(流行说法)
    let cuspText = T('notOnCusp', 'Not on a cusp')
    for (let i = 0; i < ZODIAC_THRESHOLDS.length; i++) {
      const th = ZODIAC_THRESHOLDS[i]
      if (Math.abs(doy - th.doy) <= 1) {
        const before = ZODIAC_THRESHOLDS[(i + 11) % 12]
        cuspText = T('cuspOf', 'Born on the {a}–{b} cusp')
          .replace('{a}', T(`sign.${before.key}`, ZODIAC_META[before.key].display))
          .replace('{b}', T(`sign.${th.key}`, ZODIAC_META[th.key].display))
        break
      }
    }
    return {
      sign: T(`sign.${key}`, meta.display),
      dates: meta.dates,
      element: T(ELEMENT_L10N[meta.element][0], ELEMENT_L10N[meta.element][1]),
      modality: T(MODALITY_L10N[meta.modality][0], MODALITY_L10N[meta.modality][1]),
      polarity: meta.positive
        ? T('polarity.positive', 'Positive (extroverted)')
        : T('polarity.negative', 'Negative (introverted)'),
      cusp: cuspText,
    }
  },
  note: '♈ Sun sign by birth month and day. Landing on a changeover date (±1 day) only means the Sun was crossing between signs — you still belong to exactly one; "cusps" are popular astrology, not astronomy.',
})
