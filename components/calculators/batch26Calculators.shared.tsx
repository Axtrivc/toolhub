'use client'



/** 分钟数 → m:ss / h:mm:ss(比赛时间与配速通用) */
export function fmtClock(totalMinutes: number): string {
  const total = Math.round(totalMinutes * 60)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}
