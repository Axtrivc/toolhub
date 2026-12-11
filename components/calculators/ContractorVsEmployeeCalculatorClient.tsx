'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { ContractorVsEmployeeCalculatorL10n } from '@/lib/i18n/tools-l10n/contractor-vs-employee-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { SS_WAGE_BASE } from '@/lib/us-tax-tables'

const tui = makeRegistryTui({ 'contractor-vs-employee-calculator': ContractorVsEmployeeCalculatorL10n })

// ───────────────────────────────────────────
// 1099 vs W-2 Calculator (同额年收入的税后对比)
// ───────────────────────────────────────────

/** 两套身份的完整测算(compute 与 compare 共用)。输入非法返回 null。 */
function contractorVsEmployee(pay: number, effRate: number, health1099: number, premiumsW2: number, matchValue: number) {
  if (!(pay > 0) || effRate < 0 || effRate > 60 || health1099 < 0 || premiumsW2 < 0 || matchValue < 0) return null
  // 社保工资基数取 2027 年 SSA 公布值 $192,300(2026 为 $184,500),见 lib/us-tax-tables.ts
  const ssCap = SS_WAGE_BASE['2027']
  const addlThreshold = 200000 // 单身 0.9% 附加医保线(与 self-employment-tax 工具同口径)
  // 1099:SE 税按 92.35% 计;超 $200k 部分加 0.9% 附加医保(Form 8959);
  // 半额 SE 税与 SE 医保都减所得税税基
  const seBase = pay * 0.9235
  const seTax = 0.124 * Math.min(seBase, ssCap) + 0.029 * seBase + 0.009 * Math.max(0, seBase - addlThreshold)
  const tax1099 = effRate * Math.max(0, pay - seTax / 2 - health1099)
  const net1099 = pay - seTax - tax1099 - health1099
  // W-2:雇员侧 FICA 7.65%(社保部分封顶),工资超 $200k 部分同样代扣 0.9%;
  // 保费税前;匹配额是额外到手价值
  const ficaW2 = 0.062 * Math.min(pay, ssCap) + 0.0145 * pay + 0.009 * Math.max(0, pay - addlThreshold)
  const taxW2 = effRate * Math.max(0, pay - premiumsW2)
  const netW2 = pay - ficaW2 - taxW2 - premiumsW2 + matchValue
  return { seTax, tax1099, net1099, ficaW2, taxW2, netW2 }
}

export const ContractorVsEmployeeCalculatorClient = makeCalculatorClient({
  slug: 'contractor-vs-employee-calculator',
  l10n: ContractorVsEmployeeCalculatorL10n,
  urlState: true,
  sample: { pay: '100000', effRate: '22', health1099: '7200', premiumsW2: '2400', matchValue: '2000' },
  presets: [
    { label: 'Same $100k, full benefits', values: { pay: '100000', effRate: '22', health1099: '7200', premiumsW2: '2400', matchValue: '2000' } },
    { label: 'High-paying contract $150k', values: { pay: '150000', effRate: '24', health1099: '9600', premiumsW2: '2400', matchValue: '3000' } },
    { label: 'Entry design job $60k', values: { pay: '60000', effRate: '18', health1099: '6000', premiumsW2: '1800', matchValue: '1200' } },
  ],
  inputs: [
    { key: 'pay', label: 'Annual pay (both scenarios)', suffix: '$', default: '100000', slider: { min: 10000, max: 400000, step: 2500 } },
    { key: 'effRate', label: 'Effective income tax rate', suffix: '%', default: '22', slider: { min: 0, max: 45, step: 0.5 } },
    { key: 'health1099', label: 'Health insurance you buy (1099)', suffix: '$', default: '7200', slider: { min: 0, max: 30000, step: 200 } },
    { key: 'premiumsW2', label: 'Employee-paid premiums (W-2)', suffix: '$', default: '2400', slider: { min: 0, max: 15000, step: 100 } },
    { key: 'matchValue', label: '401(k) match + benefits value (W-2)', suffix: '$', default: '2000', slider: { min: 0, max: 20000, step: 250 } },
  ],
  outputs: [
    { key: 'netDiff', label: '1099 net minus W-2 net', highlight: true },
    { key: 'net1099', label: '1099 take-home (after tax + benefits)' },
    { key: 'netW2', label: 'W-2 take-home (after tax + benefits)' },
    { key: 'seTax', label: 'SE tax (1099 side)' },
    { key: 'ficaW2', label: 'Employee FICA (W-2 side)' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tui('contractor-vs-employee-calculator', locale, k, fb)
    const r = contractorVsEmployee(toNumStrict(v.pay), toNum(v.effRate) / 100, toNum(v.health1099), toNum(v.premiumsW2), toNum(v.matchValue))
    if (!r) {
      return { netDiff: `⚠️ ${T('errInvalid', 'Pay must be positive, tax rate 0-60%, amounts non-negative')}`, net1099: '—', netW2: '—', seTax: '—', ficaW2: '—' }
    }
    return {
      netDiff: fmtUSD(r.net1099 - r.netW2),
      net1099: fmtUSD(r.net1099),
      netW2: fmtUSD(r.netW2),
      seTax: fmtUSD(r.seTax),
      ficaW2: fmtUSD(r.ficaW2),
    }
  },
  chart: { kind: 'compare', title: 'Where the same salary goes' },
  compare: (v) => {
    const r = contractorVsEmployee(toNumStrict(v.pay), toNum(v.effRate) / 100, toNum(v.health1099), toNum(v.premiumsW2), toNum(v.matchValue))
    if (!r) return null
    const health1099 = toNum(v.health1099)
    const premiumsW2 = toNum(v.premiumsW2)
    const matchValue = toNum(v.matchValue)
    return {
      rows: [
        { label: '1099 contractor', segments: [
          { label: 'Taxes', value: r.seTax + r.tax1099, color: 'var(--chart-ink)' },
          { label: 'Benefits cost', value: health1099, color: 'var(--chart-amber)' },
          { label: 'Take-home', value: r.net1099, color: 'var(--chart-teal)' },
        ] },
        { label: 'W-2 employee', segments: [
          { label: 'Taxes', value: r.ficaW2 + r.taxW2, color: 'var(--chart-ink)' },
          { label: 'Benefits cost', value: premiumsW2, color: 'var(--chart-amber)' },
          { label: 'Take-home + match', value: r.netW2, color: 'var(--chart-teal)' },
        ] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '⚖️ Same number on paper, different deal in practice: the 1099 side pays both halves of FICA (15.3% on 92.35% of pay, plus the 0.9% Additional Medicare Tax above $200k — mirrored on the W-2 side) and buys its own benefits, but gains the SE health deduction and the half-SE deduction; the W-2 side splits FICA and may collect a match. Not modeled: QBI pass-through deduction, state tax, unemployment insurance.',
})
