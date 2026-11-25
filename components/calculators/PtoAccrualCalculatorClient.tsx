'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { PtoAccrualCalculatorL10n } from '@/lib/i18n/tools-l10n/pto-accrual-calculator'

// ── PTO 累积计算器:年假总额 + 累积率 + 已用 + 结转上限 → 余额与年末预测 ──
export const PtoAccrualCalculatorClient = makeCalculatorClient({
  slug: 'pto-accrual-calculator',
  l10n: PtoAccrualCalculatorL10n,
  inputs: [
    { key: 'annualHours', label: 'Annual PTO allowance', suffix: 'h', default: '120', slider: { min: 0, max: 260, step: 4 } },
    // 分段控件 4 段在 360px 每段仅容 ~6 字符:选项用「次数/年」短式保期数信息,
    // 周频名称映射上移到字段标签,移动端不再省略号截断(审计 B10)
    { key: 'frequency', label: 'Pay frequency (52 weekly · 26 biweekly · 24 semimonthly · 12 monthly)', default: '26', options: [
      { label: '52/yr', value: '52' },
      { label: '26/yr', value: '26' },
      { label: '24/yr', value: '24' },
      { label: '12/yr', value: '12' },
    ]},
    { key: 'periodsElapsed', label: 'Pay periods elapsed this year', default: '18', slider: { min: 0, max: 52, step: 1 } },
    { key: 'usedHours', label: 'PTO hours already used', suffix: 'h', default: '40', slider: { min: 0, max: 260, step: 1 } },
    { key: 'carryCap', label: 'Carryover cap (0 = carry nothing)', suffix: 'h', default: '40', slider: { min: 0, max: 400, step: 5 } },
  ],
  outputs: [
    { key: 'balance', label: 'Current balance (accrued − used)', highlight: true },
    { key: 'accrued', label: 'Accrued so far' },
    { key: 'perPeriod', label: 'Accrual per pay period' },
    { key: 'usedDisp', label: 'Used so far' },
    { key: 'yearEnd', label: 'Year-end balance if unused' },
    { key: 'carried', label: 'Carried into next year' },
    { key: 'forfeited', label: 'Forfeited at rollover' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(PtoAccrualCalculatorL10n, locale, k, fb)
    const annual = Number(v.annualHours)
    const freq = Number(v.frequency)
    const elapsed = Number(v.periodsElapsed)
    const used = Number(v.usedHours)
    const cap = Number(v.carryCap)
    if (![annual, freq, elapsed, used, cap].every((x) => isFinite(x)) || annual < 0 || freq <= 0 || elapsed < 0 || used < 0 || cap < 0) {
      return { balance: `⚠️ ${L('errInput', 'Allowance, periods, used, and cap cannot be negative')}`, accrued: '—', perPeriod: '—', usedDisp: '—', yearEnd: '—', carried: '—', forfeited: '—' }
    }
    const rate = annual / freq
    const accrued = rate * elapsed
    const balance = accrued - used
    const yearEnd = annual - used
    // cap=0 → use-it-or-lose-it:年底余额全部作废;上限足够大则全额结转
    const carried = Math.max(0, Math.min(yearEnd, cap))
    const forfeited = Math.max(0, yearEnd - carried)
    const h = (x: number) => `${fmtNum(x, 2)} h`
    return {
      balance: balance < 0
        ? `${h(balance)} · ${L('negative', 'negative — borrowed against future accrual')}`
        : h(balance),
      accrued: h(accrued),
      perPeriod: `${fmtNum(rate, 2)} h`,
      usedDisp: h(used),
      yearEnd: h(yearEnd),
      carried: h(carried),
      forfeited: forfeited > 0 ? `${h(forfeited)} · ${L('useIt', 'schedule time off before Dec 31')}` : L('noneLost', 'None — everything carries over'),
    }
  },
  presets: [
    { label: 'US standard (2 weeks)', values: { annualHours: '80', frequency: '26', periodsElapsed: '13', usedHours: '24', carryCap: '40' } },
    { label: 'Generous tech (4 weeks)', values: { annualHours: '160', frequency: '24', periodsElapsed: '16', usedHours: '60', carryCap: '80' } },
    { label: 'Use-it-or-lose-it', values: { annualHours: '120', frequency: '26', periodsElapsed: '26', usedHours: '40', carryCap: '0' } },
  ],
  chart: {
    title: 'Annual allowance: used vs remaining',
    slices: [
      { valueKey: 'usedDisp', label: 'Used', color: 'var(--chart-amber)' },
      { valueKey: 'yearEnd', label: 'Remaining', color: 'var(--chart-teal)' },
    ],
    centerLabel: 'Annual allowance',
  },
  note: '🌴 US law does not mandate paid vacation — balances come from your employer\'s accrual policy (accrual = allowance ÷ pay periods). "Current balance" counts only what has accrued so far; the year-end row assumes you take no more time off. For EU readers: statutory minimums (20 days EU / 24+ in some countries) make caps rare.',
})
