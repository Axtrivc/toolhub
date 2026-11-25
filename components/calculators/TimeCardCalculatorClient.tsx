'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { TimeCardCalculatorL10n } from '@/lib/i18n/tools-l10n/time-card-calculator'

/** 解析 "HH:MM" / "H:MM"(24 小时制,冒号或 h 分隔);裸数字(如 "7.75"/"32.5")按十进制小时;空串与非法返回 NaN */
function parseHours(s: string): number {
  const t = s.trim()
  // 空串 ≠ 00:00:00:00 恰是合法打卡时刻,清空打卡框若静默按午夜解释
  // 会产出看似合法的错误工时(审计 B10:clockOut=17:00 时被算成 17h 班)。
  // 需要「空 = 0」语义的字段(weekSoFar)由调用方自行短路,不经本函数。
  if (t === '') return NaN
  const m = t.match(/^(\d{1,3})[:h](\d{1,2})$/)
  if (m) {
    const h = parseInt(m[1], 10)
    const min = parseInt(m[2], 10)
    if (min > 59) return NaN
    return h + min / 60
  }
  const n = Number(t)
  return isFinite(n) ? n : NaN
}

// ── 工时卡计算器:每日上下班时刻 + 休息扣除 → 日工时 + 周合计 + 加班标注 ──
export const TimeCardCalculatorClient = makeCalculatorClient({
  slug: 'time-card-calculator',
  l10n: TimeCardCalculatorL10n,
  inputs: [
    { key: 'clockIn', label: 'Clock in (HH:MM)', default: '08:30', type: 'text', placeholder: '08:30' },
    { key: 'clockOut', label: 'Clock out (HH:MM)', default: '17:00', type: 'text', placeholder: '17:00' },
    { key: 'breakMin', label: 'Unpaid break', suffix: 'min', default: '45', slider: { min: 0, max: 180, step: 5 } },
    { key: 'weekSoFar', label: 'Hours logged earlier this week', default: '32.5', type: 'text', placeholder: '32.5 or 32:30' },
    { key: 'otThreshold', label: 'Overtime threshold', suffix: 'h/week', default: '40', slider: { min: 0, max: 60, step: 1 } },
  ],
  outputs: [
    { key: 'todayHM', label: "Today's hours", highlight: true },
    { key: 'todayDec', label: "Today's hours (decimal)" },
    { key: 'weekTotal', label: 'Week total' },
    { key: 'regular', label: 'Regular (in-threshold) hours' },
    { key: 'overtime', label: 'Overtime hours' },
    { key: 'remaining', label: 'Hours left to threshold' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(TimeCardCalculatorL10n, locale, k, fb)
    const tIn = parseHours(v.clockIn)
    const tOut = parseHours(v.clockOut)
    const brk = Number(v.breakMin)
    // weekSoFar 清空 → 0(本周尚无累计,语义合理不误导);打卡时刻清空则走 errTime 报错
    const soFar = v.weekSoFar.trim() === '' ? 0 : parseHours(v.weekSoFar)
    const thr = Number(v.otThreshold)
    const bad = (msg: string) => ({
      todayHM: `⚠️ ${msg}`, todayDec: '—', weekTotal: '—', regular: '—', overtime: '—', remaining: '—',
    })
    if (isNaN(tIn) || isNaN(tOut) || isNaN(soFar)) return bad(L('errTime', 'Enter times as 24-hour HH:MM (e.g. 08:30)'))
    if (!isFinite(brk) || brk < 0) return bad(L('errBreak', 'Break minutes cannot be negative'))
    // 跨夜班:下班早于上班 → 加 24h(22:00 → 06:00)
    let span = tOut - tIn
    if (span < 0) span += 24
    const worked = span - brk / 60
    if (worked <= 0) return bad(L('errSpan', 'Break is longer than the shift — check clock times'))
    const total = soFar + worked
    const ot = Math.max(0, total - thr)
    const reg = Math.min(total, thr)
    // 进位兜底:手动输入十进制小时(如 8.9999)四舍五入后分钟可到 60
    const hm = (x: number) => {
      let hh = Math.floor(x)
      let mm = Math.round((x % 1) * 60)
      if (mm === 60) { mm = 0; hh += 1 }
      return `${hh}h ${String(mm).padStart(2, '0')}m`
    }
    return {
      todayHM: hm(worked),
      todayDec: `${fmtNum(worked, 2)} h`,
      weekTotal: `${fmtNum(total, 2)} h`,
      regular: `${fmtNum(reg, 2)} h`,
      overtime: ot > 0
        ? `${fmtNum(ot, 2)} h · ${L('otFlag', 'past threshold')}`
        : L('noOt', 'None — still under threshold'),
      remaining: thr - total > 0 ? `${fmtNum(thr - total, 2)} h` : '0 h',
    }
  },
  presets: [
    { label: 'Standard 9-to-5', values: { clockIn: '09:00', clockOut: '17:00', breakMin: '60', weekSoFar: '32', otThreshold: '40' } },
    { label: 'Overnight shift', values: { clockIn: '22:00', clockOut: '06:00', breakMin: '30', weekSoFar: '24', otThreshold: '40' } },
    { label: 'Saturday overtime', values: { clockIn: '08:00', clockOut: '16:30', breakMin: '30', weekSoFar: '41', otThreshold: '40' } },
  ],
  chart: {
    title: 'Regular vs overtime hours this week',
    slices: [
      { valueKey: 'regular', label: 'Regular hours', color: 'var(--chart-coral)' },
      { valueKey: 'overtime', label: 'Overtime hours', color: 'var(--chart-amber)' },
    ],
    centerLabel: 'Week total',
  },
  note: '⏱️ Payroll multiplies pay by DECIMAL hours (7h 45m = 7.75), so copy the decimal figure into payroll. Overnight shifts (out earlier than in) automatically add 24 h; many systems round to the nearest quarter hour — match yours.',
})
