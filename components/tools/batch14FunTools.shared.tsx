'use client'



/** 加密级随机整数 [0, max) —— rejection sampling 无模偏差 */
export function randInt(max: number): number {
  if (max <= 0) return 0
  const range = 4294967296 // 2^32
  const limit = range - (range % max)
  const buf = new Uint32Array(1)
  let v = 0
  do {
    crypto.getRandomValues(buf)
    v = buf[0]
  } while (v >= limit)
  return v % max
}
