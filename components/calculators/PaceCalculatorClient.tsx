'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { PaceCalculatorL10n } from '@/lib/i18n/tools-l10n/pace-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'pace-calculator': PaceCalculatorL10n })

// ── 跑步配速计算器 ──
/** 'h:mm:ss' | 'mm:ss' | 'ss' → 总秒数;非法返回 NaN */
function parseDuration(s: string): number {
  const parts = s.trim().split(':').map(Number)
  if (parts.some((n) => !Number.isFinite(n))) return NaN
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
  if (parts.length === 2) return parts[0] * 60 + parts[1]
  if (parts.length === 1) return parts[0]
  return NaN
}

/** 秒 → 'h:mm:ss'(≥1h)或 'mm:ss' */
function formatDuration(totalSec: number): string {
  const sec = Math.round(totalSec)
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const pad = (x: number) => String(x).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

const RACE_DISTANCES_KM: [string, number][] = [
  ['5K', 5],
  ['10K', 10],
  ['Half marathon', 21.0975],
  ['Marathon', 42.195],
]

export const PaceCalculatorClient = makeCalculatorClient({
  slug: 'pace-calculator',
  l10n: PaceCalculatorL10n,
  urlState: true,
  // 常见比赛距离一键填充(E2/chips):全部按 6:00/km 的新手友好水平
  // (半马 21.0975×360=7595s→2:06:35;全马 42.195×360=15190s→4:13:10)
  presets: [
    { label: '5K · 30:00', values: { distance: '5', time: '30:00' } },
    { label: '10K · 1:00:00', values: { distance: '10', time: '1:00:00' } },
    { label: 'Half marathon · 2:06:35', values: { distance: '21.0975', time: '2:06:35' } },
    { label: 'Marathon · 4:13:10', values: { distance: '42.195', time: '4:13:10' } },
  ],
  inputs: [
    { key: 'distance', label: 'Distance', suffix: 'km', default: '10', slider: { min: 0.5, max: 50, step: 0.5 } },
    // type:'text' 必须显式声明:时长 "50:00" 不是数值,走默认 number 输入框会被
    // 浏览器清洗成空串(出厂默认显示不出来、用户也输入不了带冒号的成绩)
    { key: 'time', label: 'Finish time', type: 'text', default: '50:00', placeholder: 'h:mm:ss or mm:ss' },
    { key: 'unit', label: 'Pace unit', default: 'km', options: [
      { label: 'Per kilometer', value: 'km' },
      { label: 'Per mile', value: 'mile' },
    ]},
  ],
  outputs: [
    { key: 'pace', label: 'Pace', highlight: true },
    { key: 'speed', label: 'Speed' },
    { key: 'races', label: 'Equivalent race predictions' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('pace-calculator', locale, key, fb)
    const distance = toNumStrict(v.distance)
    const timeSec = parseDuration(v.time)
    // 空输入保持 '—' 占位(出厂默认观感);非空但非法(负数/乱格式)时把提示放到
    // highlight 键,走工厂 ⚠️ 红卡——原先引导语挂在 races 普通结果键上,
    // 会被当作结果导出到 Copy Summary/CSV,且红卡永不触发(brief2 #1)
    if (!v.distance.trim() || !v.time.trim()) {
      return { pace: '—', speed: '—', races: '—' }
    }
    if (isNaN(distance) || distance <= 0 || isNaN(timeSec) || timeSec <= 0) {
      return { pace: `⚠️ ${tui('pace-calculator', locale, 'errInvalid', 'Enter a positive distance and a time like 45:30')}`, speed: '—', races: '—' }
    }
    const perUnitKm = v.unit === 'mile' ? 1.609344 : 1
    const paceSec = (timeSec / distance) * perUnitKm
    const speedKmh = (distance / timeSec) * 3600
    const speed = v.unit === 'mile'
      ? `${fmtNum(speedKmh / 1.609344, 2)} mph`
      : `${fmtNum(speedKmh, 2)} km/h`
    // 等效成绩预测(同配速外推;不做 Riegel 减速修正,保持可解释性)。
    // 用 ' · ' 分隔:ResultCard 无 whitespace-pre,'\n' 会被折叠成空格挤成一行;
    // 赛事名经 race.* 键本地化(en 回退即原英文名),与 preset.* 芯片用词对齐
    const lines = RACE_DISTANCES_KM.map(([name, km]) => {
      const t = (timeSec / distance) * km
      return `${T(`race.${name}`, name)}: ${formatDuration(t)}`
    })
    return {
      pace: `${formatDuration(paceSec)} /${v.unit}`,
      speed,
      races: lines.join(' · '),
    }
  },
  chart: { kind: 'series', title: 'Finish times by distance' },
  series: (v) => {
    const distance = Number(v.distance)
    const parts = v.time.trim().split(':').map(Number)
    if (parts.some((n) => !Number.isFinite(n))) return null
    const timeSec = parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0]
    if (!(distance > 0) || !(timeSec > 0)) return null
    const races: [string, number][] = [['5K', 5], ['10K', 10], ['Half', 21.0975], ['Marathon', 42.195]]
    return {
      xLabels: races.map(([n]) => n),
      lines: [{ key: 'finish', label: 'Predicted finish time', color: 'var(--chart-coral)', points: races.map(([, km]) => (timeSec / distance) * km / 60), area: true }],
      formatY: (n) => formatDuration(n * 60),
    }
  },
  note: '🏃 Race predictions assume you hold the same pace — most runners slow slightly over longer distances, so treat longer predictions as optimistic targets.',
})
