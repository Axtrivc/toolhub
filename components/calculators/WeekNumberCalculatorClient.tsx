'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { WeekNumberCalculatorL10n } from '@/lib/i18n/tools-l10n/week-number-calculator'
import { DAY, fmtUtcDate } from './batch30Calculators.shared'

// ── 周数计算器:任意日期 → ISO 8601 周数 + 周起止 + 年内进度 ──
export const WeekNumberCalculatorClient = makeCalculatorClient({
  slug: 'week-number-calculator',
  l10n: WeekNumberCalculatorL10n,
  inputs: [
    { key: 'date', label: 'Date', default: '2026-12-28', type: 'text', placeholder: 'YYYY-MM-DD' },
  ],
  outputs: [
    { key: 'isoWeek', label: 'ISO week', highlight: true },
    { key: 'weekStart', label: 'Week starts (Monday)' },
    { key: 'weekEnd', label: 'Week ends (Sunday)' },
    { key: 'isoYear', label: 'ISO week-numbering year' },
    { key: 'weeksInYear', label: 'Weeks in that ISO year' },
    { key: 'weeksRemaining', label: 'ISO weeks remaining after this one' },
    // thisWeek 依赖客户端当前日期:SSR/首帧显示 '—' 占位,挂载后 deriveNow 补齐。
    // 不加 sublabel 说明(原 'Loads after mount' 是开发口吻,已按审计移除)
    { key: 'thisWeek', label: 'This week (today)' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(WeekNumberCalculatorL10n, locale, k, fb)
    const bad = { isoWeek: `⚠️ ${L('errDate', 'Enter the date as YYYY-MM-DD')}`, weekStart: '—', weekEnd: '—', isoYear: '—', weeksInYear: '—', weeksRemaining: '—', thisWeek: '—' }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date.trim())) return bad
    const t = Date.parse(v.date.trim() + 'T00:00:00Z')
    if (isNaN(t)) return bad
    // ISO 8601:周一为一周之始;含当年第一个周四的那周 = 第 1 周。
    // 取本日期所在周的周四,其所属年即 ISO 年;再数从 ISO 年 1/1 起的第几周。
    const dayNr = (new Date(t).getUTCDay() + 6) % 7 // Mon=0 … Sun=6
    const thursday = t + (3 - dayNr) * DAY
    const ty = new Date(thursday).getUTCFullYear()
    const jan1 = Date.UTC(ty, 0, 1)
    const week = Math.floor((thursday - jan1) / DAY / 7) + 1
    const weekStart = t - dayNr * DAY
    const weekEnd = weekStart + 6 * DAY
    // 12/28 恒落在 ISO 年最后一周 → 该年的总周数(52 或 53)
    const dec28 = Date.UTC(ty, 11, 28)
    const d28nr = (new Date(dec28).getUTCDay() + 6) % 7
    const d28thu = dec28 + (3 - d28nr) * DAY
    const d28y = new Date(d28thu).getUTCFullYear()
    const weeksIn = Math.floor((d28thu - Date.UTC(d28y, 0, 1)) / DAY / 7) + 1
    return {
      isoWeek: `${ty}-W${String(week).padStart(2, '0')}`,
      weekStart: fmtUtcDate(weekStart),
      weekEnd: fmtUtcDate(weekEnd),
      isoYear: `${ty}`,
      weeksInYear: `${weeksIn}`,
      weeksRemaining: `${weeksIn - week}`,
      thisWeek: '—',
    }
  },
  // 挂载后按客户端当前日期补齐 "本周" 输出(SSR 不计算,保证水合一致)
  deriveNow: (_v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(WeekNumberCalculatorL10n, locale, k, fb)
    const now = new Date()
    const t = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
    const dayNr = (new Date(t).getUTCDay() + 6) % 7
    const thursday = t + (3 - dayNr) * DAY
    const ty = new Date(thursday).getUTCFullYear()
    const week = Math.floor((thursday - Date.UTC(ty, 0, 1)) / DAY / 7) + 1
    return { thisWeek: L('weekFmt', '{y}-W{w}').replace('{y}', String(ty)).replace('{w}', String(week).padStart(2, '0')) }
  },
  presets: [
    { label: 'Jan 1, 2026 → W1', values: { date: '2026-01-01' } },
    { label: 'Dec 28, 2026 → W53', values: { date: '2026-12-28' } },
    { label: 'Jan 1, 2027 → still 2026!', values: { date: '2027-01-01' } },
  ],
  note: '🗓️ ISO 8601 weeks start on Monday, and week 1 is the week containing the year\'s first Thursday — so Jan 1 can belong to week 52/53 of the PREVIOUS year (Jan 1, 2027 is 2026-W53). The US "week 1 = week with Jan 1" convention shifts by a week in some years.',
})
