'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { pregnancyDueDateCalculatorL10n } from '@/lib/i18n/tools-l10n/pregnancy-due-date-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'pregnancy-due-date-calculator': pregnancyDueDateCalculatorL10n })

export const PregnancyDueDateCalculatorClient = makeCalculatorClient({
  slug: 'pregnancy-due-date-calculator',
  l10n: pregnancyDueDateCalculatorL10n,
  inputs: [
    { key: 'lmp', label: 'First day of last period (YYYY-MM-DD)', default: '2026-01-01', type: 'text', placeholder: 'YYYY-MM-DD' },
  ],
  outputs: [
    { key: 'due', label: 'Estimated due date', highlight: true },
    { key: 'conceived', label: 'Likely conception date' },
    { key: 'weeks', label: 'Current week', sublabel: 'Assumes today' },
  ],
  compute: (v) => {
    // 纯 UTC 日历运算:避免本地时区 setDate 与 toISOString(UTC) 混用
    // 导致的日期偏移(欧美时区结果早一天)与 hydration 不一致
    const t = Date.parse(v.lmp + 'T00:00:00Z')
    if (isNaN(t)) return { due: '—', conceived: '—', weeks: '—' }
    const day = 86400000
    const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
    // Naegele 法则:LMP + 280 天;受孕日 ≈ LMP + 14 天(孕期自受孕起 266 天)
    return {
      due: iso(t + 280 * day),
      conceived: iso(t + 14 * day),
      // 当前周依赖 now,SSR 期不计算(显示 '—'),挂载后由 deriveNow 补齐
      weeks: '—',
    }
  },
  // 挂载后基于当前时间派生 "Current week"(工厂只在客户端 effect 中调用)
  deriveNow: (v, locale) => {
    const t = Date.parse(v.lmp + 'T00:00:00Z')
    if (isNaN(t)) return { weeks: '—' }
    const now = new Date()
    const weeks = Math.floor((now.getTime() - t) / (7 * 24 * 60 * 60 * 1000))
    const valid = weeks >= 0 && weeks <= 42
    return {
      weeks: valid
        ? tui('pregnancy-due-date-calculator', locale, 'weekN', 'Week {n}').replace('{n}', String(weeks))
        : tui('pregnancy-due-date-calculator', locale, 'notPregnant', 'Not pregnant / past due'),
    }
  },
  note: '🤰 Naegele\'s rule: due date = LMP + 280 days. Only an estimate — only 5% of babies arrive on their due date.',
})
