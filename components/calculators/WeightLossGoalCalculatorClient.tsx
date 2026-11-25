'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { WeightLossGoalCalculatorL10n } from '@/lib/i18n/tools-l10n/weight-loss-goal-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'weight-loss-goal-calculator': WeightLossGoalCalculatorL10n })

// ───────────────────────────────────────────
// Weight Loss Goal(缺口 / 周数 / 达成日期)
// ───────────────────────────────────────────
export const WeightLossGoalCalculatorClient = makeCalculatorClient({
  slug: 'weight-loss-goal-calculator',
  l10n: WeightLossGoalCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'current', label: 'Current weight', suffix: 'kg', default: '85', slider: { min: 40, max: 250, step: 0.5 } },
    { key: 'goal', label: 'Goal weight', suffix: 'kg', default: '75', slider: { min: 40, max: 250, step: 0.5 } },
    { key: 'rate', label: 'Weekly loss rate', suffix: 'kg/week', default: '0.5', slider: { min: 0.1, max: 1.5, step: 0.05 } },
  ],
  outputs: [
    { key: 'toLose', label: 'Total to lose', sublabel: 'kg' },
    { key: 'weeks', label: 'Weeks to goal', highlight: true },
    { key: 'dailyDeficit', label: 'Daily calorie deficit', sublabel: '7,700 kcal per kg' },
    { key: 'goalDate', label: 'Goal date' },
    { key: 'safety', label: 'Pace check' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('weight-loss-goal-calculator', locale, key, fb)
    const current = toNumStrict(v.current)
    const goal = toNumStrict(v.goal)
    const rate = toNumStrict(v.rate)
    if (!(current > 0) || !(goal > 0) || !(rate > 0)) {
      return {
        toLose: '—',
        weeks: `⚠️ ${T('errInvalid', 'Enter positive weights and a rate above zero')}`,
        dailyDeficit: '—', goalDate: '—', safety: '—',
      }
    }
    if (goal >= current) {
      return {
        toLose: '—',
        weeks: `⚠️ ${T('errGoal', 'Goal weight must be below current weight (this tool covers loss only)')}`,
        dailyDeficit: '—', goalDate: '—', safety: '—',
      }
    }
    const toLose = current - goal
    const weeks = toLose / rate
    const deficit = (rate * 7700) / 7
    const wk = T('unit.wk', 'wk')
    let safety: string
    if (rate > 1) safety = `⚠️ ${T('pace.warn', 'Above 1 kg/week: muscle-loss and rebound risk climbs')}`
    else if (deficit > 1000) safety = `⚠️ ${T('pace.deficitWarn', 'Deficit exceeds 1,000 kcal — most people need to eat back exercise calories')}`
    else if (rate <= 0.25) safety = `✅ ${T('pace.gentle', 'Gentle pace — the easiest to sustain')}`
    else safety = `✅ ${T('pace.ok', 'Within the recommended 0.25-1 kg/week range')}`
    return {
      toLose: `${fmtNum(toLose, 1)} kg`,
      // 标签已是 "Weeks to goal",值只给取整周数 + 单位;此前 "20.0 (20 wk)"
      // 同一数字说三遍(标签/数值/括号),读起来像模板拼接错误
      weeks: `${Math.ceil(weeks)} ${wk}`,
      dailyDeficit: `${fmtNum(deficit, 0)} kcal/day`,
      // 目标日期依赖"今天":SSR/首帧恒 '—',挂载后由 deriveNow 补齐
      goalDate: '—',
      safety,
    }
  },
  deriveNow: (v): Record<string, string> => {
    const current = toNumStrict(v.current)
    const goal = toNumStrict(v.goal)
    const rate = toNumStrict(v.rate)
    if (!(current > 0) || !(goal > 0) || !(rate > 0) || goal >= current) return {}
    const days = Math.round(((current - goal) / rate) * 7)
    const d = new Date()
    d.setDate(d.getDate() + days)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return { goalDate: iso }
  },
  chart: { kind: 'series', title: 'Week-by-week weight projection' },
  series: (v) => {
    const current = toNumStrict(v.current)
    const goal = toNumStrict(v.goal)
    const rate = toNumStrict(v.rate)
    if (!(current > 0) || !(goal > 0) || !(rate > 0) || goal >= current || rate > 3) return null
    const weeks = (current - goal) / rate
    // x 轴刻度防叠印:LineAreaChart 按 labelEvery 抽稀后再强制补末刻度,
    // (n-1)%labelEvery ≠ 0 时倒数第二刻度会与末刻度挤到一起 —— 360px 下
    // n=21 的 W18(居中)与 W20(右对齐)相距仅 ~22px,叠成 "WW80"。
    // 把步数收敛到 {12,6,4,3,2}:这些 n=steps+1 在移动端(÷4)与桌面(÷7)
    // 两种抽稀密度下都整除,刻度恒均匀;体重投影是精确直线,降采样不改曲线。
    const SAFE_STEPS = [12, 6, 4, 3, 2]
    const rawSteps = Math.min(Math.max(Math.ceil(weeks), 2), 24)
    const steps = SAFE_STEPS.find((s) => s <= rawSteps) ?? 2
    const stride = weeks / steps
    const xLabels: string[] = []
    const weight: number[] = []
    const goalLine: number[] = []
    for (let i = 0; i <= steps; i++) {
      // 步距 < 1 周时取 1 位小数,避免 Math.round 把相邻刻度撞成重复标签
      // (如 6.4 周计划 → W6/W6;不足 2 周的极短计划 → W0/W0/W0)
      const wk = i * stride
      xLabels.push(stride >= 1 ? `W${Math.round(wk)}` : `W${wk.toFixed(1)}`)
      weight.push(current - (current - goal) * (i / steps))
      goalLine.push(goal)
    }
    return {
      xLabels,
      lines: [
        { key: 'weight', label: 'Weight', color: 'var(--chart-coral)', points: weight, area: true },
        { key: 'goal', label: 'Goal weight', color: 'var(--chart-teal)', points: goalLine, dashed: true },
      ],
      formatY: (n) => `${n.toFixed(1)} kg`,
    }
  },
  presets: [
    { label: 'Classic 10 kg @ 0.5', values: { current: '85', goal: '75', rate: '0.5' } },
    { label: 'Slow & steady', values: { current: '80', goal: '72', rate: '0.25' } },
    { label: 'Pre-summer push', values: { current: '90', goal: '82', rate: '0.75' } },
  ],
  note: '📉 7,700 kcal ≈ 1 kg of body fat is the working convention; real loss includes water and glycogen — the fast first two weeks are partly water. Deficits beyond 1,000 kcal/day get hard to sustain and cost muscle.',
})
