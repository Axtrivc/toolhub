'use client'

import { fmtNum } from '@/lib/format'

/**
 * 第三十三批(B13 电子与音频):
 * Ohm's law / LED resistor / Voltage divider / Delay time
 * (resistor color code、tone generator、BPM tap 在 components/tools/batch33Tools.tsx;
 *  faq-schema 与 number-to-words 是 makeTextTool 文本工具,同在 batch33Tools)
 *
 * 本批 compute 内提示串直接 import 各 tools-l10n 词典 + tuiFromEntry
 * (与 per-file accessor 查表行为一致,免额外生成 accessor)。
 */

/**
 * 工程单位格式化:0.863 A → "863 µA"、4700 Ω → "4.70 kΩ"、0.165 W → "165 mW"
 * refAbs:可选参考量级 —— 用它(而非 n 自己)决定 SI 前缀,让一组值同前缀输出。
 * 环形图(BreakdownChart)从显示串 parseNumeric 取数:两个功耗若各自选前缀,
 * "2.28 W vs 120.00 mW" 会被当成 2.28 : 120 把比例画反;同前缀则比例恒真。
 * 注意极小尾数仍会落入 fmtNum 的科学计数法分支,环图功耗对改用 fmtEngPair
 * (共前缀 + 自适应小数位)双保险。
 */
export function fmtEng(n: number, unit: string, digits = 2, refAbs?: number): string {
  if (!isFinite(n)) return '—'
  const ref = Math.abs(refAbs ?? n)
  if (ref === 0) return `0 ${unit}`
  if (ref < 1e-6) return `${fmtNum(n * 1e9, digits)} n${unit}`
  if (ref < 1e-3) return `${fmtNum(n * 1e6, digits)} µ${unit}`
  if (ref < 1) return `${fmtNum(n * 1e3, digits)} m${unit}`
  if (ref < 1e3) return `${fmtNum(n, digits)} ${unit}`
  if (ref < 1e6) return `${fmtNum(n / 1e3, digits)} k${unit}`
  if (ref < 1e9) return `${fmtNum(n / 1e6, digits)} M${unit}`
  return `${fmtNum(n / 1e9, digits)} G${unit}`
}
