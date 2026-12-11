'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, fmtNum, toNum, toNumStrict } from '@/lib/format'
import { mortgageCalculatorL10n } from '@/lib/i18n/tools-l10n/mortgage-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'mortgage-calculator': mortgageCalculatorL10n })

export const MortgageCalculatorClient = makeCalculatorClient({
  slug: 'mortgage-calculator',
  l10n: mortgageCalculatorL10n,
  urlState: true,
  allowCompare: true,
  presets: [
    { label: '30-Yr Fixed (7.2%)', values: { rate: '7.2', years: '30' } },
    { label: '15-Yr Fixed (6.5%)', values: { rate: '6.5', years: '15' } },
    { label: 'FHA Loan (3.5% Down)', values: { down: '3.5', pmiRate: '0.55' } },
    { label: 'Jumbo Loan ($1M)', values: { home: '1000000', down: '20' } },
  ],
  inputs: [
    { key: 'home', label: 'Home price', suffix: '$', default: '400000' },
    { key: 'down', label: 'Down payment', suffix: '%', default: '20', slider: { min: 0, max: 100, step: 1 } },
    { key: 'rate', label: 'Interest rate', suffix: '%', default: '7.2', slider: { min: 0, max: 15, step: 0.05 } },
    { key: 'years', label: 'Loan term', suffix: 'years', default: '30', slider: { min: 1, max: 40, step: 1 } },
    { key: 'tax', label: 'Property tax (per year)', suffix: '$', default: '3600' },
    { key: 'insurance', label: 'Home insurance (per year)', suffix: '$', default: '1500' },
    { key: 'hoa', label: 'HOA fees (per month)', suffix: '$', default: '0' },
    { key: 'pmiRate', label: 'PMI rate (yearly)', suffix: '%', default: '0.5' },
    { key: 'extra', label: 'Extra monthly payment', suffix: '$', default: '0', slider: { min: 0, max: 2000, step: 25 } },
  ],
  outputs: [
    { key: 'piti', label: 'Total monthly payment (PITI)', highlight: true },
    { key: 'monthly', label: 'Monthly payment (P&I)' },
    { key: 'loan', label: 'Loan amount' },
    { key: 'total', label: 'Total interest paid' },
    { key: 'taxM', label: 'Property tax / month' },
    { key: 'insM', label: 'Insurance / month' },
    { key: 'pmiM', label: 'PMI / month', sublabel: 'Auto $0 at 20%+ down' },
    { key: 'hoaM', label: 'HOA / month' },
    { key: 'payoff', label: 'Payoff with extra payment', sublabel: 'Enter extra > $0' },
    { key: 'saved', label: 'Interest saved by extra' },
    { key: 'timeSaved', label: 'Time saved' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('mortgage-calculator', locale, key, fb)
    // 严格解析核心金额字段:空串/非法输入返回 NaN 走错误提示,而非被折叠成 0 静默出结果
    const home = toNumStrict(v.home)
    const downPct = toNumStrict(v.down)
    if (isNaN(home) || isNaN(downPct)) {
      return {
        piti: `⚠️ ${T('errInvalidInput', 'Enter valid numbers in all fields')}`,
        monthly: '—', loan: '—', total: '—', taxM: '—', insM: '—',
        pmiM: '—', hoaM: '—', payoff: '—', saved: '—', timeSaved: '—', principal: '—',
      }
    }
    const months = Math.round(toNum(v.years) * 12)
    if (months <= 0) {
      return {
        piti: `⚠️ ${T('errYears', 'Years must be greater than 0')}`,
        monthly: '—', loan: '—', total: '—', taxM: '—', insM: '—',
        pmiM: '—', hoaM: '—', payoff: '—', saved: '—', timeSaved: '—', principal: '—',
      }
    }
    // 房价必须 > 0、首付在 0-100%:负首付会算出"贷款比房价还高还收 PMI"的荒谬结果,
    // 负利率同样直接流入摊销
    if (home <= 0 || downPct < 0 || downPct > 100) {
      return {
        piti: `⚠️ ${home <= 0 ? T('errHomePrice', 'Home price must be greater than 0') : downPct < 0 ? T('errNonNegative', 'Values cannot be negative') : T('errDownOver100', 'Down payment cannot exceed 100%')}`,
        monthly: '—', loan: '—', total: '—', taxM: '—', insM: '—',
        pmiM: '—', hoaM: '—', payoff: '—', saved: '—', timeSaved: '—', principal: '—',
      }
    }
    const rateInput = toNumStrict(v.rate)
    // 年利率上限 100%:滑杆范围外的手输大值会让 (1+r)^n 溢出为 Infinity,
    // pi = Inf/Inf = NaN 且提前还款循环首轮即跳出,payoff 错显 "1 month"
    if (isNaN(rateInput) || rateInput < 0 || rateInput > 100 || toNum(v.tax) < 0 || toNum(v.insurance) < 0 || toNum(v.hoa) < 0 || toNum(v.pmiRate) < 0 || toNum(v.extra) < 0) {
      return {
        piti: `⚠️ ${isNaN(rateInput) ? T('errInvalidInput', 'Enter valid numbers in all fields') : rateInput < 0 ? T('errNonNegative', 'Values cannot be negative') : rateInput > 100 ? T('errRateMax', 'Interest rate must be 100% or less') : T('errNonNegative', 'Values cannot be negative')}`,
        monthly: '—', loan: '—', total: '—', taxM: '—', insM: '—',
        pmiM: '—', hoaM: '—', payoff: '—', saved: '—', timeSaved: '—', principal: '—',
      }
    }
    const loan = home * (1 - downPct / 100)
    const rate = rateInput / 100 / 12
    // 标准摊销月供,与 LoanCalculatorClient 同式:M = P·r(1+r)^n / ((1+r)^n − 1)
    let pi: number
    if (rate === 0) pi = loan / months
    else {
      const f = Math.pow(1 + rate, months)
      pi = (loan * rate * f) / (f - 1)
    }
    // 税/保险按年额 ÷ 12 折月;HOA 输入本身就是月度
    const taxM = toNum(v.tax) / 12
    const insM = toNum(v.insurance) / 12
    const hoaM = toNum(v.hoa)
    // PMI = 贷款额 × 年PMI率 / 12,仅当首付 < 20%(LTV > 80%)时计收,否则自动 $0
    const pmiM = downPct < 20 ? (loan * (toNum(v.pmiRate) / 100)) / 12 : 0
    const piti = pi + taxM + insM + pmiM + hoaM
    // 基线总利息(不含额外还款)
    const total = pi * months - loan

    // 提前还款模拟:每月额外金额直接冲本金;600 个月上限防死循环
    let payoff = '—'
    let saved = '—'
    let timeSaved = '—'
    const extra = toNum(v.extra)
    if (extra > 0 && loan > 0) {
      let bal = loan
      let interestPaid = 0
      let m = 0
      while (bal > 0 && m < 600) {
        const interest = bal * rate
        const pay = Math.min(pi + extra, bal + interest)
        interestPaid += interest
        bal = bal + interest - pay
        m++
      }
      if (bal > 0) {
        payoff = `⚠️ ${T('errPayoffCap', 'Not paid off within 600 months')}`
      } else {
        // "N months (X.Y yrs)" 格式;单复数:<12 个月只显月数
        const fmtMonths = (n: number): string => {
          if (n < 12) {
            return n === 1
              ? T('monthsOne', '1 month')
              : T('monthsN', '{m} months').replace('{m}', String(n))
          }
          const yrs = T('yrsN', '{y} yrs').replace('{y}', fmtNum(n / 12, 1))
          return T('monthsYrs', '{m} months ({y})')
            .replace('{m}', String(n))
            .replace('{y}', yrs)
        }
        payoff = fmtMonths(m)
        saved = fmtUSD(Math.max(0, total - interestPaid), 0)
        timeSaved = fmtMonths(months - m)
      }
    }
    return {
      piti: fmtUSD(piti),
      monthly: fmtUSD(pi),
      loan: fmtUSD(loan),
      total: fmtUSD(total, 0),
      taxM: fmtUSD(taxM),
      insM: fmtUSD(insM),
      pmiM: fmtUSD(pmiM),
      hoaM: fmtUSD(hoaM),
      payoff,
      saved,
      timeSaved,
      principal: fmtUSD(loan, 0),
    }
  },
  note: '🏠 PMI is added automatically only when your down payment is under 20% (LTV above 80%) — at 20%+ down it is $0. Tax & insurance are yearly amounts ÷ 12; HOA is monthly. Extra payments go straight to principal. Presets ≈ Freddie Mac PMMS averages (30-yr 7.23%, 15-yr 6.51% as of Dec 10, 2026; checked 2026-12).',
  chart: [
    {
      title: 'Total Paid: Principal vs Interest',
      centerLabel: 'Total',
      slices: [
        { valueKey: 'principal', label: 'Principal (loan amount)', color: 'var(--chart-teal)' },
        { valueKey: 'total', label: 'Interest (cost of borrowing)', color: 'var(--chart-ink)' },
      ],
    },
    {
      kind: 'series',
      title: 'Loan Balance Over Time',
      titleKey: 'chartTitleBalance',
    },
  ],
  // 余额双曲线:逐月摊销模拟(与 compute 同式),年度采样;
  // 有/无 extra 两条余额曲线,中间绿色区域 = 提前还款差距(extra > 0 才有意义)
  series: (v) => {
    const home = toNumStrict(v.home)
    const downPct = toNumStrict(v.down)
    const rateInput = toNumStrict(v.rate)
    if (isNaN(home) || isNaN(downPct) || isNaN(rateInput) || home <= 0 || downPct < 0 || downPct > 100 || rateInput < 0) return null
    const months = Math.round(toNum(v.years) * 12)
    if (months <= 0) return null
    const loan = home * (1 - downPct / 100)
    if (loan <= 0) return null
    const rate = rateInput / 100 / 12
    const extra = Math.max(0, toNum(v.extra))
    let pi: number
    if (rate === 0) pi = loan / months
    else {
      const f = Math.pow(1 + rate, months)
      pi = (loan * rate * f) / (f - 1)
    }
    // 逐月走两条曲线,年度(12 步)采样;600 月上限与 compute 一致
    const base: number[] = [loan]
    const withExtra: number[] = [loan]
    let balB = loan
    let balE = loan
    for (let m = 1; m <= Math.min(months, 600); m++) {
      balB = Math.max(0, balB + balB * rate - pi)
      if (balE > 0) balE = Math.max(0, balE + balE * rate - Math.min(pi + extra, balE * (1 + rate)))
      if (m % 12 === 0 || m === months) {
        base.push(balB)
        withExtra.push(balE)
      }
    }
    return {
      xLabels: base.map((_, i) => `Y${i}`),
      lines: [
        { key: 'base', label: 'Standard payments', color: 'var(--chart-ink)', points: base, area: true },
        { key: 'extra', label: 'With extra payment', color: 'var(--chart-teal)', points: withExtra },
      ],
      highlightBetween: extra > 0 ? { a: 'base', b: 'extra', label: 'Gap closed by extra payments' } : undefined,
      formatY: (n) => fmtUSD(n, 0),
    }
  },
})
