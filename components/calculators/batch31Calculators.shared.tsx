'use client'

import { fmtNum } from '@/lib/format'

/**
 * 第三十一批(B11 数学与统计):Quadratic / Slope / Confidence interval /
 * Sample size / Z score / Bayes / Heat index / Dew point
 *
 * compute 内需要本地化的提示串经 tuiFromEntry(L10n, ...) 直取 ——
 * 与 per-file accessor(makeRegistryTui)查表行为逐位一致,免额外生成 accessor。
 */

/** 通用数字格式:去掉尾随零(fmtNum(1.5000,4) → "1.5") */
export const f = (n: number, d = 4) => fmtNum(n, d)

/** 数学排版负号:组合表达式(方程/顶点/对称轴/判别式)里的负数用 U+2212,
 *  与本批既有的 signed()/lead()/kSign 手写 − 号保持一致(纯数值结果卡仍走 f,同全站)。 */
export const minus = (n: number, d = 4) => (n < 0 ? `−${f(Math.abs(n), d)}` : f(n, d))

// ── 置信区间计算器 ──
export const Z_BY_LEVEL: Record<string, number> = { '90': 1.6449, '95': 1.96, '99': 2.5758 }
