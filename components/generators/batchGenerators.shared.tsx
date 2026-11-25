'use client'



// ── 统计数据集解析(标准差 / 百分位共用)──
// P-1 大输入防线:数字串粘贴无上限时,逐键 O(n)/O(n log n) 解析加图表全量
// 重绘在十万级输入下会明显掉帧;超上限只统计前 1 万个,并在结果卡上以警告
// 后缀提示(与 lcm-gcd 的「ignored: …」结果内联警告同一惯例)
export const DATASET_NUMS_MAX = 10000

export function parseDataset(
  raw: string,
  T?: (key: string, fb: string) => string,
): { nums: number[]; notice: string } {
  // 先做字符级粗切再 tokenize:1 万个数字平均长度远小于 24 字符,
  // 巨型粘贴(MB 级)不再整体 split 出百万级 token 数组
  const scanCharsMax = DATASET_NUMS_MAX * 24
  const src = raw.length > scanCharsMax ? raw.slice(0, scanCharsMax) : raw
  const tokens = src.split(/[\s,]+/).filter(Boolean)
  const nums = tokens.slice(0, DATASET_NUMS_MAX).map(Number).filter((n) => isFinite(n))
  const notice =
    tokens.length > DATASET_NUMS_MAX && T
      ? ` ⚠️ ${T('datasetTruncated', 'only the first 10,000 numbers are counted')}`
      : ''
  return { nums, notice }
}

export function fmtUSDValue(n: number): string {
  // 超大指数(如 years>24000)会把 pow 推到 Infinity,直出会渲染成 "$∞"
  if (!isFinite(n)) return '—'
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
}
