'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { SocialSecurityBreakEvenCalculatorL10n } from '@/lib/i18n/tools-l10n/social-security-break-even-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'social-security-break-even-calculator': SocialSecurityBreakEvenCalculatorL10n })

// ── 社保申领回补年龄计算器 ──
// FRA 按出生年:1943-54→66;1955-59 每年 +2 个月;1960+→67(月数)
function ssFraMonths(birthYear: number): number {
  if (birthYear <= 1954) return 66 * 12
  if (birthYear >= 1960) return 67 * 12
  return 66 * 12 + (birthYear - 1954) * 2
}

function fmtAgeFromMonths(totalMonths: number): string {
  const rounded = Math.round(totalMonths) // 先取整再拆,避免 "78 yr 12 mo"
  const y = Math.floor(rounded / 12)
  const m = rounded % 12
  return `${y} yr ${m} mo`
}

export const SocialSecurityBreakEvenCalculatorClient = makeCalculatorClient({
  slug: 'social-security-break-even-calculator',
  l10n: SocialSecurityBreakEvenCalculatorL10n,
  urlState: true,
  inputs: [
    // 1943 起出生者 FRA 与延迟奖励(2/3%/mo)才适用本表口径,故下限 1943
    { key: 'birthYear', label: 'Birth year', default: '1965', slider: { min: 1943, max: 2010, step: 1 } },
    { key: 'pia', label: 'Monthly benefit at FRA (PIA)', suffix: '$', default: '2000', slider: { min: 500, max: 6000, step: 50 } },
  ],
  presets: [
    { label: 'Average earner ($2,000)', values: { pia: '2000' } },
    { label: 'Higher earner ($2,800)', values: { pia: '2800' } },
    { label: 'Maximum ($4,000+)', values: { pia: '4000' } },
  ],
  outputs: [
    { key: 'benefit62', label: 'Claim at 62', sublabel: 'After the early-claiming reduction' },
    { key: 'benefitFRA', label: 'Claim at FRA' },
    { key: 'benefit70', label: 'Claim at 70', sublabel: 'Includes delayed credits' },
    // 工具同名的主结果是回补年龄(移动端 sticky 条/分享卡都取 highlight),
    // 三档月额是并列输入派生值——主结果落在 breakEven1 才贴合工具定位。
    // 输出保持 6 张:结果网格在桌面为 3 列(>4 输出),6 = 3+3 两行铺满,
    // 不留半行空位;FRA 年龄(1965→67y0m)与 80 岁累计由图表曲线与 FAQ 承载。
    { key: 'breakEven1', label: 'FRA catches age-62 at', highlight: true },
    { key: 'breakEven2', label: 'Age-70 catches FRA at' },
    { key: 'at85', label: 'Cumulative by 85' },
  ],
  compute: (v, locale) => {
    const birthYear = Math.round(toNum(v.birthYear))
    const pia = toNumStrict(v.pia)
    if (!Number.isInteger(birthYear) || birthYear < 1943 || birthYear > 2010 || isNaN(pia) || pia <= 0) {
      return {
        benefit62: `⚠️ ${tui('social-security-break-even-calculator', locale, 'errInvalid', 'Enter a birth year between 1943 and 2010 and a positive PIA')}`,
        benefitFRA: '—', benefit70: '—', breakEven1: '—', breakEven2: '—', at85: '—',
      }
    }
    const fraM = ssFraMonths(birthYear)
    // 提前申领:前 36 个月每月 5/9%,超出部分每月 5/12%;延迟(1943+ 出生)每月 2/3%
    const monthsEarly = Math.max(0, fraM - 62 * 12)
    const reduction = Math.min(monthsEarly, 36) * (5 / 9) + Math.max(0, monthsEarly - 36) * (5 / 12)
    const b62 = pia * (1 - reduction / 100)
    const bFRA = pia
    const monthsDelayed = Math.max(0, 70 * 12 - fraM)
    const b70 = pia * (1 + (monthsDelayed * 2) / 3 / 100)
    // 回补点:晚领者累计追上早领者的月份(自 62 岁起算的绝对月龄)
    const be1 = (fraM - 62 * 12) * bFRA / (bFRA - b62) + 62 * 12
    const be2 = (70 * 12 - fraM) * b70 / (b70 - bFRA) + fraM
    const cumAt = (b: number, startM: number, age: number) => b * Math.max(0, (age * 12 - startM))
    return {
      benefit62: fmtUSD(b62, 0),
      benefitFRA: fmtUSD(bFRA, 0),
      benefit70: fmtUSD(b70, 0),
      breakEven1: fmtAgeFromMonths(be1),
      breakEven2: fmtAgeFromMonths(be2),
      at85: `62: ${fmtUSD(cumAt(b62, 62 * 12, 85), 0)} · FRA: ${fmtUSD(cumAt(bFRA, fraM, 85), 0)} · 70: ${fmtUSD(cumAt(b70, 70 * 12, 85), 0)}`,
    }
  },
  chart: { kind: 'series', title: 'Cumulative benefits (age 62-90)' },
  series: (v) => {
    const birthYear = Math.round(toNum(v.birthYear))
    const pia = toNum(v.pia)
    if (!Number.isInteger(birthYear) || birthYear < 1943 || birthYear > 2010 || !(pia > 0)) return null
    const fraM = ssFraMonths(birthYear)
    const monthsEarly = Math.max(0, fraM - 62 * 12)
    const reduction = Math.min(monthsEarly, 36) * (5 / 9) + Math.max(0, monthsEarly - 36) * (5 / 12)
    const b62 = pia * (1 - reduction / 100)
    const b70 = pia * (1 + (Math.max(0, 70 * 12 - fraM) * 2) / 3 / 100)
    const ages: number[] = []
    for (let a = 62; a <= 90; a += 2) ages.push(a)
    const cum = (b: number, startM: number, a: number) => b * Math.max(0, a * 12 - startM)
    return {
      xLabels: ages.map((a) => `${a}`),
      lines: [
        { key: 'at62', label: 'Claim at 62', color: 'var(--chart-coral)', points: ages.map((a) => cum(b62, 62 * 12, a)), area: true },
        { key: 'atFRA', label: 'Claim at FRA', color: 'var(--chart-teal)', points: ages.map((a) => cum(pia, fraM, a)) },
        { key: 'at70', label: 'Claim at 70', color: 'var(--chart-amber)', points: ages.map((a) => cum(b70, 70 * 12, a)) },
      ],
      formatY: (n2) => fmtUSD(n2, 0),
    }
  },
  note: '🎂 Nominal dollars, no COLA or taxes. Early-filing reduction: 5/9% per month for the first 36 months, 5/12% beyond; delayed credits (born 1943+) accrue 2/3% per month. If your health outlook clearly beats the break-even age, delaying usually wins; otherwise claiming early is the safer bet.',
})
