'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { PregnancyWeightGainCalculatorL10n } from '@/lib/i18n/tools-l10n/pregnancy-weight-gain-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'pregnancy-weight-gain-calculator': PregnancyWeightGainCalculatorL10n })

// ─────────────────────────────────────────────
// Pregnancy Weight Gain Calculator(IOM 2009)
// ─────────────────────────────────────────────
// IOM 单/双胎区间:total = 全程增重区间(kg),rate = 孕中晚期每周速率(kg/周)
const IOM_SINGLE: Record<string, { total: [number, number]; rate: number }> = {
  under: { total: [12.5, 18], rate: 0.51 },
  normal: { total: [11.5, 16], rate: 0.42 },
  over: { total: [7, 11.5], rate: 0.28 },
  obese: { total: [5, 9], rate: 0.22 },
}

// 偏瘦双胎无 IOM 建议(rate/total 为 null,由 UI 明示而非编数)
const IOM_TWINS: Record<string, { total: [number, number] | null; rate: number | null }> = {
  under: { total: null, rate: null },
  normal: { total: [17, 25], rate: 0.63 },
  over: { total: [14, 23], rate: 0.58 },
  obese: { total: [11, 19], rate: 0.49 },
}

const KG_TO_LB = 2.20462

// kg 格式化:常规 1 位小数;|kg| < 0.1 时升到 2 位 —— fmtNum 对小于
// 显示精度的非零值走科学计数法(0.5×1/13=0.0385 → "3.8462e-2"),
// 孕 1-2 周的 "Expected gain by now" 会渲染成 "3.8462e-2 kg",健康
// 指标给用户看科学计数法是误导性呈现,这里按量级自适应小数位规避
const fmtKg = (kg: number) => `${fmtNum(kg, kg !== 0 && Math.abs(kg) < 0.1 ? 2 : 1)} kg`

/** 从输入推导 BMI 档/本周推荐区间/当前增重;非法或双胎偏瘦返回 null(bmiKey 字段单独放行) */
function pregnancyModel(v: Record<string, string>): {
  bmi: number; bmiKey: string; gain: number;
  expLo: number; expHi: number; rate: number; total: [number, number] | null;
} | { twinsUnder: true } | null {
  const h = toNumStrict(v.height)
  const pre = toNumStrict(v.preWeight)
  const cur = toNumStrict(v.curWeight)
  const week = toNumStrict(v.week)
  if ([h, pre, cur, week].some((n) => Number.isNaN(n))) return null
  if (h < 120 || h > 220 || pre <= 0 || pre > 400 || cur <= 0 || cur > 500) return null
  if (!Number.isInteger(week) || week < 1 || week > 42) return null
  const bmi = pre / Math.pow(h / 100, 2)
  const bmiKey = bmi < 18.5 ? 'under' : bmi < 25 ? 'normal' : bmi < 30 ? 'over' : 'obese'
  const twins = v.babies === 'twins'
  const table = twins ? IOM_TWINS[bmiKey] : IOM_SINGLE[bmiKey]
  if (table.total === null || table.rate === null) return { twinsUnder: true }
  // 孕早期线性铺满 0.5-2 kg;13 周后按每周速率累加
  const expLo = week <= 13 ? 0.5 * (week / 13) : 0.5 + (week - 13) * table.rate
  const expHi = week <= 13 ? 2 * (week / 13) : 2 + (week - 13) * table.rate
  return { bmi, bmiKey, gain: cur - pre, expLo, expHi, rate: table.rate, total: table.total }
}

export const PregnancyWeightGainCalculatorClient = makeCalculatorClient({
  slug: 'pregnancy-weight-gain-calculator',
  l10n: PregnancyWeightGainCalculatorL10n,
  sample: { height: '165', preWeight: '61.9', curWeight: '67.5', week: '24', babies: 'single' },
  presets: [
    { label: 'Normal BMI, week 24', values: { height: '165', preWeight: '61.9', curWeight: '67.5', week: '24', babies: 'single' } },
    { label: 'Overweight, week 30', values: { height: '165', preWeight: '78', curWeight: '84', week: '30', babies: 'single' } },
    { label: 'Twins, normal BMI', values: { height: '165', preWeight: '61.9', curWeight: '72', week: '26', babies: 'twins' } },
  ],
  inputs: [
    { key: 'height', label: 'Height', suffix: 'cm', default: '165', slider: { min: 140, max: 200, step: 1 } },
    { key: 'preWeight', label: 'Pre-pregnancy weight', suffix: 'kg', default: '61.9', slider: { min: 40, max: 150, step: 0.5 } },
    { key: 'curWeight', label: 'Current weight', suffix: 'kg', default: '67.5', slider: { min: 35, max: 180, step: 0.5 } },
    { key: 'week', label: 'Current week', default: '24', slider: { min: 1, max: 42, step: 1 } },
    { key: 'babies', label: 'Babies', default: 'single', options: [
      { label: 'Single', value: 'single' },
      { label: 'Twins', value: 'twins' },
    ]},
  ],
  outputs: [
    { key: 'status', label: 'Gain status', highlight: true },
    { key: 'bmiOut', label: 'Pre-pregnancy BMI' },
    { key: 'totalRange', label: 'Recommended total gain' },
    { key: 'expectedNow', label: 'Expected gain by now' },
    { key: 'yourGain', label: 'Your gain so far' },
    { key: 'rateOut', label: 'Weekly rate', sublabel: '2nd-3rd trimester' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('pregnancy-weight-gain-calculator', locale, key, fb)
    const m = pregnancyModel(v)
    const err = `⚠️ ${T('errInvalid', 'Enter valid values: height 120-220 cm, weight > 0, week 1-42')}`
    if (m === null) {
      return { status: err, bmiOut: '—', totalRange: '—', expectedNow: '—', yourGain: '—', rateOut: '—' }
    }
    if ('twinsUnder' in m) {
      return { status: `⚠️ ${T('noTwinsUnder', 'No IOM twin guideline for underweight BMI - ask your OB')}`, bmiOut: '—', totalRange: '—', expectedNow: '—', yourGain: '—', rateOut: '—' }
    }
    const bmiLabel = T(`bmi${m.bmiKey.charAt(0).toUpperCase()}${m.bmiKey.slice(1)}`,
      { under: 'Underweight', normal: 'Normal', over: 'Overweight', obese: 'Obese' }[m.bmiKey] as string)
    const status = m.gain < m.expLo ? T('statusBelow', 'Below recommended range')
      : m.gain > m.expHi ? T('statusAbove', 'Above recommended range')
      : T('statusWithin', 'Within recommended range')
    const lb = (kg: number) => fmtNum(kg * KG_TO_LB, 1)
    return {
      status,
      bmiOut: `${fmtNum(m.bmi, 1)} (${bmiLabel})`,
      totalRange: `${fmtKg(m.total![0])}–${fmtKg(m.total![1])} (${lb(m.total![0])}–${lb(m.total![1])} lb)`,
      expectedNow: `${fmtKg(m.expLo)}–${fmtKg(m.expHi)}`,
      yourGain: `${fmtKg(m.gain)} (${lb(m.gain)} lb)`,
      rateOut: `${fmtNum(m.rate, 2)} kg/week`,
    }
  },
  chart: {
    kind: 'gauge',
    title: 'Where your gain falls',
    valueKey: 'yourGain',
    min: 0,
    max: (v) => {
      const m = pregnancyModel(v)
      // 无效输入 / 偏瘦双胎(无 IOM 区间)返回 NaN:工厂按「解析失败静默不出图」
      // 隐藏仪表(makeCalculatorClient 的 !Number.isFinite(maxVal) 分支),
      // 避免红色 ⚠️ 卡下方还挂着一根停在 0 的指针
      if (m === null || 'twinsUnder' in m) return NaN
      return Math.max(m.expHi * 1.5 + 2, m.gain + 1.5)
    },
    zones: (v) => {
      const m = pregnancyModel(v)
      if (m === null || 'twinsUnder' in m) {
        return [{ upTo: 20, color: 'var(--chart-pale)', label: '—' }]
      }
      return [
        { upTo: m.expLo, color: 'var(--chart-coral)', label: 'Below range' },
        { upTo: m.expHi, color: 'var(--chart-teal)', label: 'On track' },
        { upTo: Math.max(m.expHi * 1.5 + 2, m.gain + 1.5), color: 'var(--chart-amber)', label: 'Above' },
      ]
    },
    formatValue: (n) => `${fmtNum(n, 1)} kg`,
  },
  note: '🤰 IOM/NAM 2009 guidelines: roughly 0.5-2 kg total in trimester one, then a steady weekly rate (0.42 kg/wk at normal BMI). Twins carry wider ranges. Numbers are a conversation with your provider, not a grade.',
})
