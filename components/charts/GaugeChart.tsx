'use client'

/**
 * 纯 SVG 半环仪表盘 - 零依赖,静态导出友好。
 */

import { ChartCard } from './chartKit'

export interface GaugeZone {
  /** 该区带上界(最后一个区带到 max) */
  upTo: number
  color: string
  label: string
}

export interface GaugeChartProps {
  title?: string
  /** 当前值(会 clamp 到 [min,max]) */
  value: number
  min: number
  max: number
  zones: GaugeZone[]
  /** 中央大字格式化(默认原始数字) */
  formatValue?: (n: number) => string
  /** 指针下方说明 */
  caption?: string
  /** 数值位置:默认保留在 SVG 指针区;below 移到图表下方 */
  valueLayout?: 'inside' | 'below'
}

const CX = 100
const CY = 104
const R = 78
const START = Math.PI // 左端(180°)
const END = 0 // 右端(0°)

/** 区带撞车时按顺序取用的语义色板(蓝/绿/黄/橙/红/紫/青/灰) */
const FALLBACK_SEMANTIC_COLORS = [
  '#3b82f6', '#22c55e', '#eab308', '#f97316', '#ef4444', '#8b5cf6', '#06b6d4', '#64748b',
]

function pointAt(angle: number, radius: number): { x: number; y: number } {
  return { x: CX + radius * Math.cos(angle), y: CY - radius * Math.sin(angle) }
}

/**
 * 在半环上画 [fracFrom, fracTo] 的弧路径(strokeWidth 承担带厚度)。
 * large-arc-flag 仅在弧度跨度 > 180°(即半环比例 > 1)时为 1 —— 旧代码误用 > 0.5,
 * 使跨度 > 50% 半环的首段画成 360° 补弧绕到圆环下方,看起来像第一段断裂脱离主环。
 */
function arcPath(fracFrom: number, fracTo: number, radius: number): string {
  if (fracTo <= fracFrom) return ''
  const a1 = START - fracFrom * Math.PI
  const a2 = START - fracTo * Math.PI
  const p1 = pointAt(a1, radius)
  const p2 = pointAt(a2, radius)
  const large = a1 - a2 > Math.PI + 1e-9 ? 1 : 0
  return `M${p1.x.toFixed(2)},${p1.y.toFixed(2)} A${radius},${radius} 0 ${large} 1 ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`
}

export function GaugeChart({ title, value, min, max, zones, formatValue, caption, valueLayout = 'inside' }: GaugeChartProps) {
  const range = max - min || 1
  const clamped = Math.max(min, Math.min(max, Number.isFinite(value) ? value : min))
  const frac = (clamped - min) / range

  // 图例与色带使用同一组互不重复的语义色:原色未与前面重复则保留,重复则依次补入语义色板
  const zoneColors: string[] = []
  const usedColors = new Set<string>()
  zones.forEach((z, i) => {
    let c = z.color
    if (usedColors.has(c.toLowerCase())) {
      c = FALLBACK_SEMANTIC_COLORS.find((sc) => !usedColors.has(sc.toLowerCase()))
        ?? `hsl(${(i * 67) % 360} 70% 45%)`
    }
    usedColors.add(c.toLowerCase())
    zoneColors.push(c)
  })

  // 区带切分:每段占半环的比例
  const segs: { fracFrom: number; fracTo: number; color: string }[] = []
  let prev = min
  for (let zi = 0; zi < zones.length; zi++) {
    const z = zones[zi]
    const upTo = Math.min(z.upTo, max)
    if (upTo <= prev) continue
    segs.push({ fracFrom: (prev - min) / range, fracTo: (upTo - min) / range, color: zoneColors[zi] })
    prev = upTo
  }
  if (segs.length > 0 && segs[segs.length - 1].fracTo < 1 && prev < max) {
    segs[segs.length - 1] = { ...segs[segs.length - 1], fracTo: 1 }
  }

  // 当前值落在哪个区带(供数值取色)
  const activeIdxRaw = zones.findIndex((z) => clamped < z.upTo)
  const activeIdx = activeIdxRaw >= 0 ? activeIdxRaw : zones.length - 1
  const activeColor = zoneColors[activeIdx] ?? 'rgb(var(--text))'

  // 指针:仅扫过内环外侧窄带(半径 48→66),完全不进入中央数值区(半径 ≤ ~43),
  // 任何旋转角度都不会遮挡数字;圆心与数值之间保持净距。
  const angleDeg = -90 + frac * 180
  const valueText = formatValue ? formatValue(clamped) : String(Math.round(clamped * 10) / 10)
  const valueFontSize = valueText.length > 8 ? 15 : valueText.length > 5 ? 17 : 19

  return (
    <ChartCard title={title}>
      <div className="flex flex-col items-center">
        <div className="relative w-full max-w-[280px]">
          <svg viewBox="0 0 200 118" className="w-full" role="img" aria-label={`${title ?? 'gauge'}: ${valueText}`}>
            <path
              d={arcPath(0, 1, R)}
              fill="none"
              stroke="rgb(var(--bg-subtle))"
              strokeWidth={14}
              strokeLinecap="butt"
            />
            {segs.map((s, i) => (
              <path
                key={i}
                d={arcPath(s.fracFrom, s.fracTo, R)}
                fill="none"
                stroke={s.color}
                strokeWidth={14}
                strokeLinecap="butt"
                opacity={0.92}
              />
            ))}
            {/* min/max 标注 */}
            <text x={pointAt(START, R).x - 2} y={pointAt(START, R).y + 12} textAnchor="middle" fontSize={9} fill="rgb(var(--text-subtle))">
              {Math.round(min)}
            </text>
            <text x={pointAt(END, R).x + 2} y={pointAt(END, R).y + 12} textAnchor="middle" fontSize={9} fill="rgb(var(--text-subtle))">
              {Math.round(max)}
            </text>
            {/* 指针(挂载后 spring 转动;reduced-motion 直接就位) */}
            <g className="chart-needle"
              style={{ transform: `rotate(${angleDeg}deg)`, transformOrigin: `${CX}px ${CY}px` }}
            >
              <polygon
                points={`${CX},${CY - 66} ${CX - 3.2},${CY - 48} ${CX + 3.2},${CY - 48}`}
                fill="rgb(var(--text))"
              />
            </g>
            <circle cx={CX} cy={CY} r={5} fill="rgb(var(--text))" pointerEvents="none" />
            <circle cx={CX} cy={CY} r={2} fill="rgb(var(--bg-card))" pointerEvents="none" />
            {valueLayout === 'inside' && (
              <text
                x={CX}
                y={CY - 17}
                textAnchor="middle"
                fontSize={valueFontSize}
                className="chart-number"
                fill={activeColor}
                stroke="rgb(var(--bg-card))"
                strokeWidth={4}
                strokeLinejoin="round"
                paintOrder="stroke"
                pointerEvents="none"
              >
                {valueText}
              </text>
            )}
          </svg>
        </div>
        {valueLayout === 'below' && (
          <div
            className="chart-number mt-1 text-center text-2xl leading-none tabular-nums"
            style={{ color: 'rgb(var(--text))' }}
          >
            {valueText}
          </div>
        )}
        {caption && (
          <p className="mt-2 text-center text-xs" style={{ color: 'rgb(var(--text-muted))' }}>
            {caption}
          </p>
        )}
        <div className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1.5">
          {zones.map((z, i) => (
            <span key={i} className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: zoneColors[i] }} aria-hidden="true" />
              <span className="text-xs" style={{ color: 'rgb(var(--text-muted))' }}>
                {z.label}
              </span>
            </span>
          ))}
        </div>
      </div>
    </ChartCard>
  )
}
