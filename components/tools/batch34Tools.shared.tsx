'use client'



/**
 * 第三十四批(B14)生成器与趣味类(自定义 client)
 * Passphrase / Border Radius / Color Palette / Image Compressor
 * Username / Secret Santa
 *
 * 随机源统一走 crypto.getRandomValues + 拒绝采样(无模偏差);
 * 随机性只在挂载后的 useEffect 或事件回调里触发,SSR/水合确定性不受影响。
 */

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
