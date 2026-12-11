'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { SelfEmploymentTaxCalculatorL10n } from '@/lib/i18n/tools-l10n/self-employment-tax-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { SS_WAGE_BASE } from '@/lib/us-tax-tables'

const tui = makeRegistryTui({ 'self-employment-tax-calculator': SelfEmploymentTaxCalculatorL10n })

// ───────────────────────────────────────────
// Self-Employment Tax Calculator (SECA)
// ───────────────────────────────────────────
// 社保工资基数(SSA contribution & benefit base):2027 $192,300 / 2026 $184,500 /
// 2025 $176,100 / 2024 $168,600(见 lib/us-tax-tables.ts)
const SE_SS_CAPS: Record<string, number> = SS_WAGE_BASE
const LATEST_SS_CAP = SS_WAGE_BASE['2027']

/** compute 与 compare 共用的 SECA + 对照 FICA 测算(两处口径必须一致)。 */
function seTaxCalc(v: Record<string, string | undefined>, profit: number, w2: number) {
  // 未知年份回退到最新已公布基数
  const ssCap = SE_SS_CAPS[v.year ?? ''] ?? LATEST_SS_CAP
  const addThreshold = v.filing === 'married' ? 250000 : 200000
  // Schedule SE:净营收 = 净利润 × 92.35%(等价于先扣雇主份额 7.65%)
  const netEarnings = profit * 0.9235
  // W-2 工资与自营收入共享同一社保工资基数:剩余额度 = cap − w2
  const ssTax = 0.124 * Math.max(0, Math.min(netEarnings, ssCap) - w2)
  // Form 8959:0.9% 附加医保税按「W-2 工资 + 自营净营收」合并超额计,且不超过自营净营收本身
  const addlMedicare = 0.009 * Math.min(netEarnings, Math.max(0, w2 + netEarnings - addThreshold))
  const medicareTax = 0.029 * netEarnings + addlMedicare
  // 净营收 < $400 整笔免 SE 税(IRC §1402):各分项与可抵扣半额一并归零
  const under = netEarnings > 0 && netEarnings < 400
  // 对照列:同一利润若按工资发放,社保基数同样与已有 W-2 工资共享(对称口径)
  const employeeFica = 0.062 * Math.min(profit, Math.max(0, ssCap - w2)) + 0.0145 * profit
  if (under) return { netEarnings, ssTax: 0, medicareTax: 0, seTax: 0, under, employeeFica }
  const seTax = ssTax + medicareTax
  return { netEarnings, ssTax, medicareTax, seTax, under, employeeFica }
}

export const SelfEmploymentTaxCalculatorClient = makeCalculatorClient({
  slug: 'self-employment-tax-calculator',
  l10n: SelfEmploymentTaxCalculatorL10n,
  urlState: true,
  sample: { netProfit: '80000', w2Wages: '0', year: '2026', filing: 'single' },
  presets: [
    { label: 'Full-time freelancer $80k', values: { netProfit: '80000', w2Wages: '0', year: '2026', filing: 'single' } },
    { label: 'Side gig $12k + W-2 $70k', values: { netProfit: '12000', w2Wages: '70000', year: '2026', filing: 'single' } },
    { label: 'High earner $250k', values: { netProfit: '250000', w2Wages: '0', year: '2026', filing: 'single' } },
  ],
  inputs: [
    { key: 'netProfit', label: 'Net profit from self-employment', suffix: '$', default: '80000', slider: { min: 0, max: 500000, step: 1000 } },
    { key: 'w2Wages', label: 'W-2 wages already taxed for Social Security', suffix: '$', default: '0', slider: { min: 0, max: 300000, step: 1000 } },
    { key: 'year', label: 'Tax year', default: '2026', options: [
      { label: '2027', value: '2027' },
      { label: '2026', value: '2026' },
      { label: '2025', value: '2025' },
      { label: '2024', value: '2024' },
    ]},
    { key: 'filing', label: 'Additional Medicare threshold', default: 'single', options: [
      { label: 'Single ($200k)', value: 'single' },
      { label: 'Married ($250k)', value: 'married' },
    ]},
  ],
  outputs: [
    { key: 'seTax', label: 'Self-employment tax', highlight: true, sublabel: 'No SE tax under $400 net earnings (IRC §1402)' },
    { key: 'netEarnings', label: 'Net earnings (× 92.35%)' },
    { key: 'ssTax', label: 'Social Security part (12.4%)' },
    { key: 'medicareTax', label: 'Medicare part (2.9% + 0.9%)', sublabel: '0.9% on wages + SE income combined over the threshold (Form 8959)' },
    { key: 'half', label: 'Deductible half (above-the-line)' },
    { key: 'employeeFica', label: 'W-2 employee FICA on same income', sublabel: 'Shares the SS wage base with your W-2 wages' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tui('self-employment-tax-calculator', locale, k, fb)
    const profit = toNumStrict(v.netProfit)
    const w2 = toNum(v.w2Wages)
    if (Number.isNaN(profit) || profit < 0 || w2 < 0) {
      return { seTax: `⚠️ ${T('errInvalid', 'Enter non-negative numbers for net profit and W-2 wages')}`, netEarnings: '—', ssTax: '—', medicareTax: '—', half: '—', employeeFica: '—' }
    }
    const r = seTaxCalc(v, profit, w2)
    return {
      seTax: fmtUSD(r.seTax),
      netEarnings: fmtUSD(r.netEarnings, 0),
      ssTax: fmtUSD(r.ssTax),
      medicareTax: fmtUSD(r.medicareTax),
      half: fmtUSD(r.seTax / 2),
      employeeFica: fmtUSD(r.employeeFica),
    }
  },
  chart: { kind: 'compare', title: 'Self-employed vs W-2 employee' },
  compare: (v) => {
    const profit = toNumStrict(v.netProfit)
    const w2 = toNum(v.w2Wages)
    if (Number.isNaN(profit) || profit < 0 || w2 < 0) return null
    const r = seTaxCalc(v, profit, w2)
    return {
      rows: [
        { label: 'SECA (self-employed)', segments: [{ label: 'Tax', value: r.seTax, color: 'var(--chart-coral)' }] },
        { label: 'FICA (W-2 employee)', segments: [{ label: 'Tax', value: r.employeeFica, color: 'var(--chart-teal)' }] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '🧾 SE tax hits 92.35% of net profit (Schedule SE). The 12.4% Social Security part stops at the wage base ($192,300 in 2027; $184,500 in 2026; $176,100 in 2025) and shares it with your W-2 wages; the 2.9% Medicare part never stops, plus 0.9% on combined W-2 wages and SE income over $200k single / $250k joint (Form 8959). Half the tax is deductible whether or not you itemize.',
})
