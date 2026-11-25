'use client'



/** 标准等额本摊月供因子:每 $1 本金的月供 */
export function amortFactor(annualRatePct: number, months: number): number {
  const r = annualRatePct / 100 / 12
  if (r <= 0) return 1 / months
  const f = Math.pow(1 + r, months)
  return (r * f) / (f - 1)
}

/** 等额本摊月供(参数非法返回 NaN) */
export function amortPayment(P: number, annualRatePct: number, months: number): number {
  if (!(P >= 0) || !(months > 0)) return NaN
  return P * amortFactor(annualRatePct, months)
}
