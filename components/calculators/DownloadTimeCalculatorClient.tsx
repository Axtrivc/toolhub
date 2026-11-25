'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { DownloadTimeCalculatorL10n } from '@/lib/i18n/tools-l10n/download-time-calculator'

/** 秒 → "X h Y min Z s" 紧凑时长(小时/分钟为零时省略对应段;≥24h 进位到天) */
function fmtDuration(sec: number): string {
  if (!isFinite(sec) || sec < 0) return '—'
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.round(sec % 60)
  // 进位:59.7s → 60s
  const parts: string[] = []
  let mm = m
  let ss = s
  if (ss === 60) { ss = 0; mm += 1 }
  let hh = h
  if (mm === 60) { mm = 0; hh += 1 }
  if (hh >= 24) {
    // 大文件 × 慢链路动辄几十小时:"98 h" 不如 "4 d 2 h" 直观;
    // 天级下秒是噪声(totalSeconds 行保留精确秒值)
    const dayParts = [`${Math.floor(hh / 24)} d`, `${hh % 24} h`]
    if (mm > 0) dayParts.push(`${mm} min`)
    return dayParts.join(' ')
  }
  if (hh > 0) parts.push(`${hh} h`)
  if (mm > 0 || (hh > 0 && ss > 0)) parts.push(`${mm} min`)
  parts.push(`${ss} s`)
  return parts.join(' ')
}

// ── 下载时间计算器:文件大小 ÷ 网速(含协议开销)→ 时分秒 ──
export const DownloadTimeCalculatorClient = makeCalculatorClient({
  slug: 'download-time-calculator',
  l10n: DownloadTimeCalculatorL10n,
  inputs: [
    { key: 'size', label: 'File size', default: '4.5', slider: { min: 0.1, max: 1000, step: 0.1 } },
    { key: 'sizeUnit', label: 'Size unit', default: 'GB', options: [
      { label: 'MB', value: 'MB' },
      { label: 'GB', value: 'GB' },
      { label: 'TB', value: 'TB' },
    ]},
    { key: 'speed', label: 'Connection speed', default: '100', slider: { min: 1, max: 2000, step: 1 } },
    // 选项短式:Mb/MB 之辨在 note 详述;括号说明在 360px 分段控件里只会被
    // 截成 'Mbps (megabits…'(审计 B10),不如不写
    { key: 'speedUnit', label: 'Speed unit', default: 'Mbps', options: [
      { label: 'Mbps', value: 'Mbps' },
      { label: 'MB/s', value: 'MBps' },
    ]},
    { key: 'overhead', label: 'Protocol overhead', default: '10', options: [
      { label: 'None', value: '0' },
      { label: '10% TCP', value: '10' },
      { label: '15% WiFi', value: '15' },
    ]},
  ],
  presets: [
    // 只覆写 size/sizeUnit:网速保留用户当前值(与 tip 预设只动 tipPct 同款口径)
    { label: 'Streaming movie (4.5 GB)', values: { size: '4.5', sizeUnit: 'GB' } },
    { label: 'Game download (80 GB)', values: { size: '80', sizeUnit: 'GB' } },
    { label: 'Photo batch (500 MB)', values: { size: '500', sizeUnit: 'MB' } },
  ],
  outputs: [
    { key: 'time', label: 'Transfer time', highlight: true },
    { key: 'totalSeconds', label: 'Total seconds' },
    { key: 'effective', label: 'Effective throughput' },
    { key: 'payloadMB', label: 'Payload size' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(DownloadTimeCalculatorL10n, locale, k, fb)
    const size = Number(v.size)
    const speed = Number(v.speed)
    const bad = { time: `⚠️ ${L('errInput', 'File size and speed must be positive numbers')}`, totalSeconds: '—', effective: '—', payloadMB: '—' }
    if (!isFinite(size) || !isFinite(speed) || size <= 0 || speed <= 0) return bad
    const unitMB = v.sizeUnit === 'MB' ? 1 : v.sizeUnit === 'GB' ? 1000 : 1e6
    const mb = size * unitMB
    const megabits = mb * 8
    const eff = 1 - Number(v.overhead) / 100
    // MB/s 输入 ×8 换成 Mbit/s;十进制 MB(1 GB = 1000 MB,运营商口径)
    const mbps = v.speedUnit === 'MBps' ? speed * 8 : speed
    const throughput = mbps * eff
    if (throughput <= 0) return bad
    const seconds = megabits / throughput
    return {
      time: fmtDuration(seconds),
      totalSeconds: `${fmtNum(seconds, 0)} s`,
      effective: `${fmtNum(throughput / 8, 2)} MB/s`,
      payloadMB: `${fmtNum(mb, 0)} MB`,
    }
  },
  chart: { kind: 'compare', title: 'Time by connection speed' },
  compare: (v) => {
    const size = Number(v.size)
    if (!isFinite(size) || size <= 0) return null
    const unitMB = v.sizeUnit === 'MB' ? 1 : v.sizeUnit === 'GB' ? 1000 : 1e6
    const mb = size * unitMB
    const megabits = mb * 8
    const eff = 1 - Number(v.overhead) / 100
    const rows = [
      { label: '4G LTE · 25 Mbps', mbps: 25 },
      { label: 'Cable · 100 Mbps', mbps: 100 },
      { label: 'Fiber · 500 Mbps', mbps: 500 },
      { label: 'Fiber · 1 Gbps', mbps: 1000 },
    ]
    return {
      rows: rows.map((r) => ({
        label: r.label,
        segments: [{ label: 'Transfer time', value: megabits / (r.mbps * eff), color: 'var(--chart-coral)' }],
      })),
      formatTotal: (n) => fmtDuration(n),
    }
  },
  note: '📡 ISPs sell megabits (Mb), files are megabytes (MB) — 8× difference, before overhead. TCP/IP headers, retransmits, and Wi-Fi contention eat 10-15%; the effective MB/s figure is the honest one. Upload is the same math with your upload speed, usually far slower.',
})
