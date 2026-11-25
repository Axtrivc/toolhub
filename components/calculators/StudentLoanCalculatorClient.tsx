'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { StudentLoanCalculatorL10n } from '@/lib/i18n/tools-l10n/student-loan-payment-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'student-loan-payment-calculator': StudentLoanCalculatorL10n })

// ── 学生贷款三计划对比 ──
export const StudentLoanCalculatorClient = makeCalculatorClient({
  slug: 'student-loan-payment-calculator',
  l10n: StudentLoanCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'balance', label: 'Loan balance', suffix: '$', default: '35000', slider: { min: 1000, max: 300000, step: 500 } },
    { key: 'rate', label: 'Interest rate', suffix: '%', default: '6.8', slider: { min: 0, max: 12, step: 0.05 } },
    { key: 'deferred', label: 'Grace/deferment months', suffix: 'mo', default: '6', slider: { min: 0, max: 24, step: 1 } },
  ],
  presets: [
    { label: 'Unsubsidized Stafford', values: { balance: '35000', rate: '6.8', deferred: '6' } },
    { label: 'Grad school debt', values: { balance: '100000', rate: '7.6', deferred: '6' } },
    { label: 'Refinanced, no grace', values: { balance: '35000', rate: '4.5', deferred: '0' } },
  ],
  outputs: [
    { key: 'stdPay', label: 'Standard 10-yr payment', highlight: true, sublabel: '120 level payments' },
    { key: 'gradStart', label: 'Graduated first payment', sublabel: 'Steps up +25% every 2 yrs' },
    { key: 'extPay', label: 'Extended 25-yr payment' },
    { key: 'capitalized', label: 'Interest capitalized in grace' },
    // 两张利息卡是「还款期利息」(全部月供 − 还款起点本金),不含上面单列的
    // 宽限期资本化利息;标签写明口径,避免被读成全贷款周期总利息(差 $1,190)
    { key: 'totalInt10', label: 'Interest over 10-yr repayment', sublabel: 'Excludes capitalized grace interest' },
    { key: 'totalInt25', label: 'Interest over 25-yr repayment', sublabel: 'Excludes capitalized grace interest' },
  ],
  compute: (v, locale) => {
    const balance = toNumStrict(v.balance)
    const rate = toNum(v.rate)
    const deferred = toNum(v.deferred)
    if (isNaN(balance) || balance <= 0 || rate < 0 || rate > 25 || deferred < 0 || deferred > 24) {
      return {
        stdPay: `⚠️ ${tui('student-loan-payment-calculator', locale, 'errInvalid', 'Enter a positive balance, non-negative rate, and 0-24 grace months')}`,
        gradStart: '—', extPay: '—', capitalized: '—', totalInt10: '—', totalInt25: '—',
      }
    }
    const i = rate / 1200
    // 宽限期利息资本化:非补贴贷款在校/宽限期的利息并入本金
    const cap = balance * i * deferred
    const eff = balance + cap
    const amort = (months: number) => (i === 0 ? eff / months : (eff * i) / (1 - Math.pow(1 + i, -months)))
    const stdPay = amort(120)
    const extPay = amort(300)
    // 阶梯计划:10 年、每两年一段,每段月供比上一段高 25%;解出起付系数 k
    const blocks = [1, 1.25, 1.5625, 1.953125, 2.44140625]
    let k: number
    if (i === 0) {
      k = eff / (24 * blocks.reduce((s, f) => s + f, 0))
    } else {
      const a24 = (1 - Math.pow(1 + i, -24)) / i
      const disc = blocks.reduce((s, f, j) => s + f * Math.pow(1 + i, -24 * j), 0)
      k = eff / (a24 * disc)
    }
    return {
      stdPay: fmtUSD(stdPay),
      gradStart: fmtUSD(k),
      extPay: fmtUSD(extPay),
      capitalized: fmtUSD(cap),
      totalInt10: fmtUSD(stdPay * 120 - eff, 0),
      totalInt25: fmtUSD(extPay * 300 - eff, 0),
    }
  },
  chart: { kind: 'series', title: 'Remaining balance of the three plans' },
  series: (v) => {
    const balance = toNum(v.balance)
    const rate = toNum(v.rate)
    const deferred = toNum(v.deferred)
    if (!(balance > 0) || rate < 0 || rate > 25 || deferred < 0 || deferred > 24) return null
    const i = rate / 1200
    const eff = balance * (1 + i * deferred)
    const amort = (months: number) => (i === 0 ? eff / months : (eff * i) / (1 - Math.pow(1 + i, -months)))
    const stdPay = amort(120)
    const extPay = amort(300)
    const blocks = [1, 1.25, 1.5625, 1.953125, 2.44140625]
    let k: number
    if (i === 0) k = eff / (24 * blocks.reduce((s, f) => s + f, 0))
    else {
      const a24 = (1 - Math.pow(1 + i, -24)) / i
      const disc = blocks.reduce((s, f, j) => s + f * Math.pow(1 + i, -24 * j), 0)
      k = eff / (a24 * disc)
    }
    // 采样步长 20 个月(而非阶梯计划的 24 个月):共享 LineAreaChart 在窄屏只取
    // ~4 个刻度并强制补末端刻度,24 步长下末两个刻度(24y/25y)相邻互压;
    // 20 步长 16 点使末端刻度与前一刻度隔 3 个采样点,移动端不再叠字,
    // 桌面刻度恰好落在 0/5/10/15/20/25y。
    const marks: number[] = []
    for (let m = 0; m <= 300; m += 20) marks.push(m)
    if (marks[marks.length - 1] !== 300) marks.push(300)
    const walk = (payAt: (m: number) => number) => {
      const pts: number[] = []
      let bal = eff
      let mi = 0
      let nextMark = 0
      while (nextMark < marks.length) {
        if (mi === marks[nextMark]) {
          pts.push(Math.max(0, bal))
          nextMark++
          continue
        }
        const p = payAt(mi)
        bal = bal * (1 + i) - p
        if (bal < 0) bal = 0
        mi++
      }
      return pts
    }
    return {
      xLabels: marks.map((m) => `${Math.round(m / 12)}y`),
      lines: [
        { key: 'std', label: 'Standard 10-yr', color: 'var(--chart-coral)', points: walk(() => stdPay), area: true },
        { key: 'grad', label: 'Graduated 10-yr', color: 'var(--chart-rust)', points: walk((m) => k * blocks[Math.min(4, Math.floor(m / 24))]) },
        { key: 'ext', label: 'Extended 25-yr', color: 'var(--chart-amber)', points: walk(() => extPay) },
      ],
      formatY: (n2) => fmtUSD(n2, 0),
    }
  },
  note: '🎓 Graduated plans fit careers that start low and rise fast: lower payments early, steeper steps later, and more total interest than standard. Pay whatever interest you can during grace — every capitalized dollar rides along for the whole repayment.',
})
