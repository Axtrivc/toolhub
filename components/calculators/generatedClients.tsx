'use client'

import { makeCalculatorClient } from '@/components/calculator/makeCalculatorClient'
import { makeUnitConverter } from '@/components/calculators/makeUnitConverter'
import { fmtUSD, fmtNum, toNum } from '@/lib/format'
import { tui } from '@/lib/i18n/tool-l10n-accessors/calculators/generatedClients'
import { tipCalculatorL10n } from '@/lib/i18n/tools-l10n/tip-calculator'
import { discountCalculatorL10n } from '@/lib/i18n/tools-l10n/discount-calculator'
import { salesTaxCalculatorL10n } from '@/lib/i18n/tools-l10n/sales-tax-calculator'
import { compoundInterestCalculatorL10n } from '@/lib/i18n/tools-l10n/compound-interest-calculator'
import { lengthConverterL10n } from '@/lib/i18n/tools-l10n/length-converter'

/**
 * 批量生成的计算器客户端组件
 * 每个计算器 = 一个 CalculatorConfig,用工厂函数渲染。
 * 新增计算器只需在这里加一个 export const。
 */

// ───────────────────────────────────────────
// Tip Calculator(小费计算器)
// ───────────────────────────────────────────
export const TipCalculatorClient = makeCalculatorClient({
  slug: 'tip-calculator',
  l10n: tipCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'bill', label: 'Bill amount', suffix: '$', default: '50', placeholder: '50.00', slider: { min: 0, max: 500, step: 5 } },
    { key: 'tipPct', label: 'Tip percentage', suffix: '%', default: '18', slider: { min: 0, max: 40, step: 1 } },
    { key: 'people', label: 'Number of people', default: '2', slider: { min: 1, max: 20, step: 1 } },
  ],
  outputs: [
    { key: 'tip', label: 'Tip amount', highlight: false },
    { key: 'total', label: 'Total bill', highlight: true },
    { key: 'perPerson', label: 'Per person', sublabel: 'Split evenly' },
  ],
  compute: (v, locale) => {
    const bill = toNum(v.bill)
    const tipPct = toNum(v.tipPct)
    const people = Math.round(toNum(v.people))
    // 负账单会算出负小费,负税率会算出负小费/负总额——均直接拦截(折扣/销售税同口径)
    if (bill < 0 || tipPct < 0) {
      return {
        tip: '—',
        total: `⚠️ ${tui('tip-calculator', locale, bill < 0 ? 'errNonNegativeBill' : 'errNonNegativeTip', bill < 0 ? 'Bill amount cannot be negative' : 'Tip percentage cannot be negative')}`,
        perPerson: '—',
      }
    }
    const tip = bill * (tipPct / 100)
    const total = bill + tip
    return {
      tip: fmtUSD(tip),
      total: fmtUSD(total),
      perPerson:
        people >= 1
          ? fmtUSD(total / people)
          : `⚠️ ${tui('tip-calculator', locale, 'errMinOnePerson', 'Enter at least 1 person')}`,
    }
  },
  presets: [
    { label: '15% adequate', values: { tipPct: '15' } },
    { label: '18% good', values: { tipPct: '18' } },
    { label: '20% excellent', values: { tipPct: '20' } },
    { label: '25% outstanding', values: { tipPct: '25' } },
  ],
  chart: { kind: 'compare', title: 'Bill vs tip' },
  compare: (v) => {
    const bill = toNum(v.bill), pct = toNum(v.tipPct)
    if (!(bill >= 0) || !(pct >= 0)) return null
    const tip = bill * (pct / 100)
    return {
      rows: [
        { label: 'Total bill', segments: [
          { label: 'Bill', value: bill, color: 'var(--chart-coral)' },
          { label: 'Tip', value: tip, color: 'var(--chart-teal)' },
        ] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '💡 Common tip rates: 15% for adequate service, 18% for good service, 20%+ for excellent service.',
})

// ───────────────────────────────────────────
// Discount Calculator(折扣计算器)
// ───────────────────────────────────────────
export const DiscountCalculatorClient = makeCalculatorClient({
  slug: 'discount-calculator',
  l10n: discountCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'price', label: 'Original price', suffix: '$', default: '80', slider: { min: 0, max: 2000, step: 10 } },
    { key: 'discount', label: 'Discount', suffix: '%', default: '25', slider: { min: 0, max: 100, step: 1 } },
  ],
  outputs: [
    { key: 'savings', label: 'You save', highlight: false },
    { key: 'final', label: 'Final price', highlight: true },
    { key: 'paid', label: 'You pay', sublabel: 'Including discount' },
  ],
  compute: (v, locale) => {
    const price = toNum(v.price)
    const discount = toNum(v.discount)
    const T = (key: string, fb: string) => tui('discount-calculator', locale, key, fb)
    // 折扣超出 0–100% 或原价为负会算出无意义结果,直接拦截
    if (discount < 0 || discount > 100) {
      return { savings: '—', final: `⚠️ ${T('errDiscountRange', 'Discount must be 0–100%')}`, paid: '—' }
    }
    if (price < 0) {
      return { savings: '—', final: `⚠️ ${T('errNonNegativePrice', 'Original price cannot be negative')}`, paid: '—' }
    }
    const savings = price * (discount / 100)
    const final = price - savings
    return {
      savings: fmtUSD(savings),
      final: fmtUSD(final),
      paid: `${fmtNum((1 - discount / 100) * 100, 0)}% ${T('ofOriginal', 'of original')}`,
    }
  },
  presets: [
    { label: '10% off', values: { discount: '10' } },
    { label: '25% off', values: { discount: '25' } },
    { label: '50% off', values: { discount: '50' } },
    { label: '70% off', values: { discount: '70' } },
  ],
  chart: { kind: 'compare', title: 'You pay vs you save' },
  compare: (v) => {
    const price = toNum(v.price), d = toNum(v.discount)
    if (!(price >= 0) || !(d >= 0) || d > 100) return null
    const save = price * (d / 100)
    return {
      rows: [
        { label: 'Original price', segments: [
          { label: 'You pay', value: price - save, color: 'var(--chart-coral)' },
          { label: 'You save', value: save, color: 'var(--chart-teal)' },
        ] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '🛍️ Calculates one percentage discount per pass. To apply a second discount manually, enter the first reduced price as the new original price.',
})

// ───────────────────────────────────────────
// Sales Tax Calculator(销售税计算器)
// ───────────────────────────────────────────
export const SalesTaxCalculatorClient = makeCalculatorClient({
  slug: 'sales-tax-calculator',
  l10n: salesTaxCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'amount', label: 'Amount', suffix: '$', default: '100', slider: { min: 0, max: 2000, step: 10 } },
    { key: 'rate', label: 'Tax rate', suffix: '%', default: '8.25', slider: { min: 0, max: 20, step: 0.25 } },
    {
      key: 'mode',
      label: 'Calculation mode',
      default: 'add',
      options: [
        { label: 'Add tax (price → price + tax)', value: 'add' },
        { label: 'Remove tax (price → price − tax)', value: 'remove' },
      ],
    },
  ],
  outputs: [
    { key: 'tax', label: 'Tax amount' },
    { key: 'result', label: 'Final amount', highlight: true },
  ],
  compute: (v, locale) => {
    const amount = toNum(v.amount)
    const rate = toNum(v.rate)
    // 负金额无意义;add 模式下负税率会算出负税,直接拦截
    if (amount < 0 || (v.mode !== 'remove' && rate < 0)) {
      return { tax: '—', result: `⚠️ ${tui('sales-tax-calculator', locale, 'errNonNegative', 'Amount and tax rate cannot be negative')}` }
    }
    // remove 模式下 1 + rate/100 作分母:rate ≤ -100% 时除零/负数无意义
    if (v.mode === 'remove' && rate <= -100) {
      return { tax: '—', result: `⚠️ ${tui('sales-tax-calculator', locale, 'errTaxRate', 'Tax rate must be above −100%')}` }
    }
    if (v.mode === 'remove') {
      // 反推:amount 是含税价,求税前
      const preTax = amount / (1 + rate / 100)
      const tax = amount - preTax
      return {
        tax: fmtUSD(tax),
        result: fmtUSD(preTax),
      }
    }
    // add:amount 是税前价
    const tax = amount * (rate / 100)
    return {
      tax: fmtUSD(tax),
      result: fmtUSD(amount + tax),
    }
  },
  chart: { kind: 'compare', title: 'Net vs tax' },
  compare: (v) => {
    const amount = toNum(v.amount), rate = toNum(v.rate)
    if (!(amount >= 0) || v.mode !== 'remove' && !(rate >= 0)) return null
    if (v.mode === 'remove') {
      if (rate <= -100) return null
      const net = amount / (1 + rate / 100)
      return {
        rows: [
          { label: 'Final amount', segments: [
            { label: 'Net amount', value: net, color: 'var(--chart-coral)' },
            { label: 'Tax', value: amount - net, color: 'var(--chart-amber)' },
          ] },
        ],
        formatTotal: (n) => fmtUSD(n),
      }
    }
    const tax = amount * (rate / 100)
    return {
      rows: [
        { label: 'Final amount', segments: [
          { label: 'Net amount', value: amount, color: 'var(--chart-coral)' },
          { label: 'Tax', value: tax, color: 'var(--chart-amber)' },
        ] },
      ],
      formatTotal: (n) => fmtUSD(n),
    }
  },
  note: '💰 Use "Remove tax" to find the pre-tax amount when you only have the final total — common for VAT and GST.',
})

// ───────────────────────────────────────────
// Compound Interest Calculator(复利计算器)
// ───────────────────────────────────────────
export const CompoundInterestCalculatorClient = makeCalculatorClient({
  slug: 'compound-interest-calculator',
  l10n: compoundInterestCalculatorL10n,
  urlState: true,
  allowCompare: true,
  presets: [
    { label: 'S&P 500 Index (10%)', values: { rate: '10' } },
    { label: 'High-Yield Savings (4.5%)', values: { rate: '4.5' } },
    { label: 'Conservative Bond (4%)', values: { rate: '4' } },
  ],
  inputs: [
    { key: 'principal', label: 'Initial investment', suffix: '$', default: '10000' },
    { key: 'monthly', label: 'Monthly contribution', suffix: '$', default: '200', slider: { min: 0, max: 2000, step: 50 } },
    { key: 'rate', label: 'Annual interest rate', suffix: '%', default: '7', slider: { min: 0, max: 15, step: 0.1 } },
    { key: 'years', label: 'Years', default: '20', slider: { min: 1, max: 50, step: 1 } },
  ],
  outputs: [
    { key: 'futureValue', label: 'Future value', highlight: true },
    { key: 'totalContributed', label: 'You contributed' },
    { key: 'interestEarned', label: 'Interest earned', sublabel: 'Compound growth' },
  ],
  compute: (v, locale) => {
    const principal = toNum(v.principal)
    const monthly = toNum(v.monthly)
    const annualRate = toNum(v.rate) / 100
    const years = toNum(v.years)
    // 负利率/负年限/负本金会算出无意义结果,直接拦截(与 series/compare 图表口径一致)
    if (annualRate < 0 || years < 0 || principal < 0 || monthly < 0) {
      return {
        futureValue: `⚠️ ${tui('compound-interest-calculator', locale, 'errNonNegative', 'Values cannot be negative')}`,
        totalContributed: '—',
        interestEarned: '—',
      }
    }
    const months = years * 12
    const monthlyRate = annualRate / 12

    // 复利公式:本金增长 + 每月定投未来值
    let futureValue = principal
    if (monthlyRate === 0) {
      futureValue = principal + monthly * months
    } else {
      // 本金复利
      futureValue = principal * Math.pow(1 + monthlyRate, months)
      // 定投未来值(年金终值)
      futureValue += monthly * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate)
    }
    const totalContributed = principal + monthly * months
    const interestEarned = futureValue - totalContributed

    return {
      futureValue: fmtUSD(futureValue, 0),
      totalContributed: fmtUSD(totalContributed, 0),
      interestEarned: fmtUSD(interestEarned, 0),
    }
  },
  note: '📈 Compound interest is "interest on interest" — the longer your time horizon, the more dramatic the growth. Starting early matters more than starting big.',
  chart: [
    {
      title: 'Your Contributions vs. Compound Growth',
      centerLabel: 'Future Value',
      slices: [
        { valueKey: 'totalContributed', label: 'Money you put in', color: 'var(--chart-coral)' },
        { valueKey: 'interestEarned', label: 'Interest earned (free money)', color: 'var(--chart-teal)' },
      ],
    },
    {
      kind: 'series',
      title: 'Growth Over Time',
      titleKey: 'chartTitleGrowth',
    },
    {
      kind: 'compare',
      title: 'Start Now vs Wait 10 Years',
      titleKey: 'chartTitleCompare',
    },
  ],
  // 堆叠对比:现在开始 vs 晚 10 年(同样本金+月供)的 投入/利息 构成对比
  compare: (v) => {
    const principal = toNum(v.principal)
    const monthly = toNum(v.monthly)
    const annualRate = toNum(v.rate) / 100
    const years = Math.round(toNum(v.years))
    if (principal < 0 || monthly < 0 || annualRate < 0 || years <= 10 || years > 100) return null
    const monthlyRate = annualRate / 12
    const grow = (months: number) => {
      let bal = principal
      for (let m = 0; m < months; m++) bal = bal * (1 + monthlyRate) + monthly
      return bal
    }
    const months = years * 12
    const finalNow = monthlyRate === 0 ? principal + monthly * months : grow(months)
    const contributedNow = principal + monthly * months
    const finalLate = monthlyRate === 0 ? principal + monthly * (months - 120) : grow(months - 120)
    const contributedLate = principal + monthly * (months - 120)
    return {
      rows: [
        {
          label: 'Start now',
          segments: [
            { label: 'You put in', value: contributedNow, color: 'var(--chart-coral)' },
            { label: 'Interest earned', value: Math.max(0, finalNow - contributedNow), color: 'var(--chart-teal)' },
          ],
        },
        {
          label: 'Wait 10 years',
          segments: [
            { label: 'You put in', value: contributedLate, color: 'var(--chart-coral)' },
            { label: 'Interest earned', value: Math.max(0, finalLate - contributedLate), color: 'var(--chart-teal)' },
          ],
        },
      ],
      formatTotal: (n) => fmtUSD(n, 0),
    }
  },
  // 增长曲线:逐年采样,总余额(面积)vs 累计投入(面积),中间 = 利息
  series: (v) => {
    const principal = toNum(v.principal)
    const monthly = toNum(v.monthly)
    const annualRate = toNum(v.rate) / 100
    const years = Math.round(toNum(v.years))
    if (principal < 0 || monthly < 0 || annualRate < 0 || years <= 0 || years > 100) return null
    const monthlyRate = annualRate / 12
    const balance: number[] = []
    const contributed: number[] = []
    const xLabels: string[] = []
    let bal = principal
    for (let y = 0; y <= years; y++) {
      if (y > 0) {
        for (let m = 0; m < 12; m++) {
          bal = bal * (1 + monthlyRate) + monthly
        }
      }
      balance.push(Math.max(0, bal))
      contributed.push(principal + monthly * 12 * y)
      xLabels.push(`Y${y}`)
    }
    // 对比线:同样本金+月供,晚 10 年才开始(Y10 前为 0;不足 10 年期限则不出)
    let late: number[] | null = null
    if (years > 10) {
      late = []
      let bl = 0
      for (let y = 0; y <= years; y++) {
        if (y > 10) {
          for (let m = 0; m < 12; m++) bl = bl * (1 + monthlyRate) + monthly
        } else if (y === 10) {
          bl = principal
        }
        late.push(y < 10 ? 0 : Math.max(0, bl))
      }
    }
    return {
      xLabels,
      lines: [
        { key: 'contributed', label: 'You put in', color: 'var(--chart-coral)', points: contributed, area: true },
        { key: 'balance', label: 'Total balance', color: 'var(--chart-teal)', points: balance, area: true },
        ...(late ? [{ key: 'balanceLate', label: 'Start 10 years later', color: 'var(--chart-ink)', points: late, dashed: true }] : []),
      ],
      highlightBetween: { a: 'contributed', b: 'balance', label: 'Interest earned' },
      formatY: (n) => fmtUSD(n, 0),
    }
  },
})

// ───────────────────────────────────────────
// Length Converter(长度转换器)
// 迁移自 makeCalculatorClient → makeUnitConverter:获得 MagnitudeRuler
// 对数量级标尺、All-units 同显面板、⇄ 交换、Quick values,
// 与其余 13 个换算器形态统一。l10n 键由 in.* / opt.* 改为 unit.*(见 bundle)。
// ───────────────────────────────────────────
export const LengthConverterClient = makeUnitConverter({
  slug: 'length-converter',
  l10n: lengthConverterL10n,
  defaultValue: '1',
  defaultFrom: 'm',
  defaultTo: 'ft',
  digits: 6,
  units: {
    mm: { label: 'Millimeters (mm)', factor: 0.001 },
    cm: { label: 'Centimeters (cm)', factor: 0.01 },
    m: { label: 'Meters (m)', factor: 1 },
    km: { label: 'Kilometers (km)', factor: 1000 },
    in: { label: 'Inches (in)', factor: 0.0254 },
    ft: { label: 'Feet (ft)', factor: 0.3048 },
    yd: { label: 'Yards (yd)', factor: 0.9144 },
    mi: { label: 'Miles (mi)', factor: 1609.344 },
  },
  note: '📏 Supports metric (mm, cm, m, km) and imperial (in, ft, yd, mi) units.',
})
