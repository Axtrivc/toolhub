'use client'



/**
 * 第三十批(B10 时间与日期推算):Time card / Business days / Week number /
 * PTO accrual / Download time / Tire size / Wind chill
 * (GPS coordinate converter 是文本变换类,在 components/tools/batch30Tools.tsx)
 *
 * 本批 compute 内需要本地化的提示串经 tuiFromEntry(L10n, ...) 直取 ——
 * 与 per-file accessor(makeRegistryTui)查表行为逐位一致,免额外生成 accessor。
 */

export const DAY = 86400000

/** UTC 日历日格式化 → "Mon, Nov 2, 2026"(SSR/客户端一致,不涉及时区) */
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function fmtUtcDate(ms: number): string {
  const d = new Date(ms)
  return `${WEEKDAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`
}
