'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { BusinessDaysCalculatorL10n } from '@/lib/i18n/tools-l10n/business-days-calculator'
import { DAY, fmtUtcDate } from './batch30Calculators.shared'

// ── 工作日推算器:某日期 ± N 个工作日(跳过周末与自定义假日)──
export const BusinessDaysCalculatorClient = makeCalculatorClient({
  slug: 'business-days-calculator',
  l10n: BusinessDaysCalculatorL10n,
  inputs: [
    { key: 'startDate', label: 'Start date', default: '2026-10-19', type: 'text', placeholder: 'YYYY-MM-DD' },
    // 选项标签从 'Add business days'/'Subtract business days' 缩短:360px 下
    // 两段各 ~15 字符,原标签被截成 'Add business d…'(审计 B10);完整语义
    // 由相邻的 'Business days' 数字字段标签补足
    { key: 'direction', label: 'Direction', default: 'add', options: [
      { label: 'Add', value: 'add' },
      { label: 'Subtract', value: 'sub' },
    ]},
    { key: 'count', label: 'Business days', default: '10', slider: { min: 1, max: 90, step: 1 } },
    { key: 'holidays', label: 'Holidays (optional)', default: '2026-11-26, 2026-12-25', type: 'text', placeholder: 'YYYY-MM-DD, comma separated' },
  ],
  outputs: [
    { key: 'targetDate', label: 'Target date', highlight: true },
    { key: 'targetISO', label: 'Target date (ISO)' },
    { key: 'calendarDays', label: 'Calendar days spanned' },
    { key: 'weekendDays', label: 'Weekend days skipped' },
    { key: 'holidayHits', label: 'Holidays skipped' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(BusinessDaysCalculatorL10n, locale, k, fb)
    const bad = (msg: string) => ({
      targetDate: `⚠️ ${msg}`, targetISO: '—', calendarDays: '—', weekendDays: '—', holidayHits: '—',
    })
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.startDate.trim())) return bad(L('errDate', 'Enter the start date as YYYY-MM-DD'))
    const start = Date.parse(v.startDate.trim() + 'T00:00:00Z')
    if (isNaN(start)) return bad(L('errDate', 'Enter the start date as YYYY-MM-DD'))
    const n = Math.round(Number(v.count))
    if (!isFinite(n) || n < 1) return bad(L('errCount', 'Business days must be at least 1'))
    // 假日集合:容忍逗号/分号/空白分隔,忽略非法片段
    const holidays = new Set(
      v.holidays.split(/[,;\s]+/).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).map((x) => Date.parse(x + 'T00:00:00Z')),
    )
    const step = v.direction === 'sub' ? -DAY : DAY
    let cur = start
    let counted = 0
    let weekends = 0
    let holidayHits = 0
    let calendar = 0
    // 逐日步进:工作日(周一至周五)且不在假日表内才计数
    while (counted < n && calendar < 4000) {
      cur += step
      calendar += 1
      const dow = new Date(cur).getUTCDay()
      if (dow === 0 || dow === 6) {
        weekends += 1
        continue
      }
      if (holidays.has(cur)) {
        holidayHits += 1
        continue
      }
      counted += 1
    }
    const iso = new Date(cur).toISOString().slice(0, 10)
    // 走查上限兜底:手输超大量(>约 2,850 个工作日)时 4,000 个日历日走不完,
    // 此时 cur 停在半路 —— 不能把未达标日期当答案静默展示(与 mortgage 的
    // "Not paid off within 600 months" 同款拦截口径)
    if (counted < n) {
      return {
        targetDate: `⚠️ ${L('errRange', 'Too many business days — the day-by-day walk stops after about 2,850 business days (~11 years)')}`,
        targetISO: '—', calendarDays: `${calendar}`, weekendDays: '—', holidayHits: '—',
      }
    }
    return {
      targetDate: fmtUtcDate(cur),
      targetISO: iso,
      calendarDays: `${calendar}`,
      weekendDays: `${weekends}`,
      holidayHits: holidayHits === 0 ? L('none', 'None in range') : `${holidayHits}`,
    }
  },
  presets: [
    { label: 'Thanksgiving week', values: { startDate: '2026-11-23', direction: 'add', count: '5', holidays: '2026-11-26' } },
    { label: '30 business days out', values: { startDate: '2026-10-19', direction: 'add', count: '30', holidays: '2026-11-26, 2026-12-25' } },
    { label: 'Back 10 business days', values: { startDate: '2026-11-02', direction: 'sub', count: '10', holidays: '' } },
  ],
  note: '📅 Counts Monday-Friday as business days and steps over your holiday list (paste any YYYY-MM-DD dates, comma separated). Need the opposite — how many business days fall BETWEEN two dates? Use the Date Difference Calculator.',
})
