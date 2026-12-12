'use client'

// Adapted from guanmo-ai/ui-moments (MIT) — Leaf Tabs.
import { useLayoutEffect, useRef } from 'react'
import { animateIfAllowed, momentTiming } from '../motion/moments'

/**
 * iOS/macOS 风格分段控件(Segmented Control)。
 *
 * 工厂对选项 ≤4 个的 select 字段自动改用本控件:
 *  - 灰底圆角容器 + 白色滑块指示器(transform 平移,spring 缓动),
 *    与 macOS System Settings / iOS 表单的分段控件同族;
 *  - 指示器宽度 = (容器宽 - 两侧 padding) / 段数,translateX(段序 × 100%)
 *    做滑动 —— 只动 transform,无布局抖动;
 *  - 按钮语义用 aria-pressed(切换型控件),键盘 Tab + Enter/Space 可达;
 *  - 选项文字不截断:窄屏放不下时自动换行(居中,最多两行常见文案),
 *    flex 拉伸保证各段等高,滑块指示器 inset-y 自适应变高的行;
 *  - SSR 首帧渲染当前值对应位置(确定性,hydration 安全),无入场动画。
 *  - 切换时指示器沿 Y 轴轻倾 12°，与滑动同步。首帧和减少动态效果时跳过。
 */
export function SegmentedControl({
  options,
  value,
  onChange,
  ariaLabel,
  id,
}: {
  options: { label: string; value: string }[]
  value: string
  onChange: (v: string) => void
  /** 字段标签(select 的 label 文本),作 radiogroup 的可访问名称 */
  ariaLabel?: string
  /** 字段 id(与 <label htmlFor> 对应;渲染在容器上) */
  id?: string
}) {
  const n = options.length
  const idx = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const faceRef = useRef<HTMLDivElement>(null)
  const prevIdx = useRef(idx)
  useLayoutEffect(() => {
    const from = prevIdx.current
    prevIdx.current = idx
    if (from === idx) return
    const turn = idx > from ? -12 : 12
    const tilt = animateIfAllowed(
      faceRef.current,
      [
        { transform: 'perspective(600px) rotateY(0deg)' },
        { transform: `perspective(600px) rotateY(${turn}deg) scaleY(1.02)` },
        { transform: 'perspective(600px) rotateY(0deg)' },
      ],
      momentTiming('control', 'slide'),
    )
    return () => tilt?.cancel()
  }, [idx])

  return (
    <div
      id={id}
      role="group"
      aria-label={ariaLabel}
      className="relative flex w-full gap-0 rounded-xl border border-hairline bg-canvas p-1 text-sm"
    >
      {/* 滑块指示器:绝对定位 + translateX 滑动(width 不含容器左右 padding) */}
      <div
        aria-hidden="true"
        className="moment-segment absolute inset-y-1"
        style={{
          width: `calc((100% - 0.5rem) / ${n})`,
          left: '0.25rem',
          transform: `translateX(${idx * 100}%)`,
        }}
      >
        <div ref={faceRef} className="h-full w-full rounded-lg bg-surface-card" />
      </div>
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={selected}
            className="relative z-10 min-w-0 flex-1 break-words rounded-lg px-1.5 max-sm:px-0.5 py-2.5 text-center text-sm font-medium leading-snug moment-segment-label focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            style={{ color: selected ? 'rgb(var(--text))' : 'rgb(var(--text-subtle))' }}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
