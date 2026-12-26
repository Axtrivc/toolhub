'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { toNum } from '@/lib/format'
import { OvulationCalculatorL10n } from '@/lib/i18n/tools-l10n/ovulation-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'ovulation-calculator': OvulationCalculatorL10n })

/**
 * 第二十七批(B7 家庭健康与宠物,2026-10)
 * Ovulation / Pregnancy weight gain / Diaper cost
 * Cat age / Cat food
 * Zodiac sign / Chinese zodiac(shoe-size 在 components/tools/batch27Tools.tsx)
 */

// ─────────────────────────────────────────────
// 共享工具:UTC 纯日历日期运算(与 pregnancy-due-date 同款,DST 安全)
// ─────────────────────────────────────────────
const MS_DAY = 86400000

const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10)

// ─────────────────────────────────────────────
// Ovulation Calculator(排卵日与易孕窗口)
// ─────────────────────────────────────────────
export const OvulationCalculatorClient = makeCalculatorClient({
  slug: 'ovulation-calculator',
  l10n: OvulationCalculatorL10n,
  // 末次月经日期属健康敏感信息,不写入 URL(浏览器历史会留痕)
  sample: { lmp: '2026-10-01', cycle: '28', luteal: '14' },
  inputs: [
    { key: 'lmp', label: 'First day of last period (YYYY-MM-DD)', default: '2026-10-01', type: 'text', placeholder: 'YYYY-MM-DD' },
    { key: 'cycle', label: 'Cycle length', suffix: 'days', default: '28', slider: { min: 21, max: 45, step: 1 } },
    // 滑杆 min 与 compute/deriveNow 校验、错误文案(9-16)对齐:免得手输 9 时
    // 数字框与滑杆位置各说各话(滑杆停在 10 的位置)
    { key: 'luteal', label: 'Luteal phase length', suffix: 'days', default: '14', slider: { min: 9, max: 16, step: 1 } },
  ],
  outputs: [
    { key: 'ovulation', label: 'Estimated ovulation day', highlight: true },
    { key: 'fertileStart', label: 'Fertile window starts' },
    { key: 'fertileEnd', label: 'Fertile window ends' },
    { key: 'nextPeriod', label: 'Next period expected' },
    { key: 'nextPeriodIn', label: 'Next period in', sublabel: 'Based on today' },
    { key: 'status', label: 'Right now', sublabel: 'Based on today' },
  ],
  compute: (v, locale) => {
    const t = Date.parse(v.lmp + 'T00:00:00Z')
    const cycle = toNum(v.cycle)
    const luteal = toNum(v.luteal)
    if (isNaN(t) || !Number.isInteger(cycle) || cycle < 21 || cycle > 45 || luteal < 9 || luteal > 16 || luteal >= cycle) {
      return {
        ovulation: `⚠️ ${tui('ovulation-calculator', locale, 'errInvalid', 'Enter a valid date (YYYY-MM-DD), cycle 21-45 days, luteal 9-16')}`,
        fertileStart: '—', fertileEnd: '—', nextPeriod: '—', status: '—', nextPeriodIn: '—',
        fertileDays: '0 days', otherDays: '0 days',
      }
    }
    // 排卵日 = 下次月经 − 黄体期;易孕窗口 = 排卵前 5 天到排卵当天(6 天,
    // ASRM/Wilcox 1995 临床口径:精子最长存活 5 天 + 卵子约 24 h)
    const ov = t + (cycle - luteal) * MS_DAY
    return {
      ovulation: isoDate(ov),
      fertileStart: isoDate(ov - 5 * MS_DAY),
      fertileEnd: isoDate(ov),
      nextPeriod: isoDate(t + cycle * MS_DAY),
      // 挂载后由 deriveNow 基于今天补齐
      status: '—',
      nextPeriodIn: '—',
      // 图表隐藏输出:窗口 6 天 vs 周期其余(值仅供 donut parseNumeric 取数,标签走 slice.* 键本地化)
      fertileDays: '6 days',
      otherDays: `${cycle - 6} days`,
    }
  },
  deriveNow: (v, locale) => {
    const T = (key: string, fb: string) => tui('ovulation-calculator', locale, key, fb)
    const t = Date.parse(v.lmp + 'T00:00:00Z')
    const cycle = toNum(v.cycle)
    const luteal = toNum(v.luteal)
    if (isNaN(t) || !Number.isInteger(cycle) || cycle < 21 || cycle > 45 || luteal < 9 || luteal > 16) {
      return { status: '—', nextPeriodIn: '—' }
    }
    // 按用户本地日历日对齐到 UTC 午夜,避免 UTC 日期在本地傍晚/凌晨偏一天
    const now = new Date()
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
    const cycleMs = cycle * MS_DAY
    let ov = t + (cycle - luteal) * MS_DAY
    // 窗口已完全过去则整周期后移。周期数直接按整除向上取整,不再用
    // 「最多 60 次的 while」——旧写法在 60 个周期用尽后 ov 仍停在过去,
    // 会渲染出 "Next ovulation in -5628 days" 这类负数倒计时(年份笔误
    // 如 2006↔2026 即可触发)。超过 60 个周期视为日期填错,提示检查
    // 而不是继续投影。
    if (ov < today) {
      const cycles = Math.ceil((today - ov) / cycleMs)
      if (cycles > 60) {
        return {
          status: `⚠️ ${T('errTooOld', 'LMP is more than 60 cycles in the past - check the date (year typo?)')}`,
          nextPeriodIn: '—',
        }
      }
      ov += cycles * cycleMs
    }
    // 下次月经倒计时:与排卵日同一轮整周期推进(np = ov + 黄体期,边界
    // 情形单独取整,保证 np ≥ today、天数非负)
    let np = t + cycle * MS_DAY
    if (np < today) np += Math.ceil((today - np) / cycleMs) * cycleMs
    const daysToPeriod = Math.round((np - today) / MS_DAY)
    const periodIn = daysToPeriod === 0
      ? T('periodToday', 'Expected today')
      : T('periodIn', 'In {n} days').replace('{n}', String(daysToPeriod))
    if (today >= ov - 5 * MS_DAY && today <= ov) {
      return { status: T('statusFertile', 'Fertile window is open now'), nextPeriodIn: periodIn }
    }
    const days = Math.round((ov - today) / MS_DAY)
    return {
      status: days === 0
        ? T('statusToday', 'Ovulation is today')
        : T('statusIn', 'Next ovulation in {n} days').replace('{n}', String(days)),
      nextPeriodIn: periodIn,
    }
  },
  chart: {
    title: 'Fertile days in your cycle',
    centerLabel: 'Cycle',
    slices: [
      { valueKey: 'fertileDays', label: 'Fertile window (6 days)', color: 'var(--chart-tan)' },
      { valueKey: 'otherDays', label: 'Rest of the cycle', color: 'var(--chart-pale)' },
    ],
  },
  note: '📅 Ovulation = next period − 14 days (the luteal phase), not a fixed time after the last one. Sperm survive up to 5 days and the egg ~24 hours, so the fertile window spans the 5 days before ovulation plus the day itself (6 days). Cycles of 21-45 days supported.',
})
