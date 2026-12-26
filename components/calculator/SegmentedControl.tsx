'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

/**
 * iOS/macOS 风格分段控件(Segmented Control)。
 *
 * 高亮滑块定位策略:
 *  - 直接测量当前激活按钮的真实 offsetLeft / offsetTop / offsetWidth / offsetHeight,
 *    不再用「总宽 ÷ 段数」估算,兼容按钮宽度不一致、折行、滚动条与缩放;
 *  - 在 useLayoutEffect 中同步写入位置与尺寸(浏览器绘制前完成),且指示器不加
 *    transform/left 过渡延迟 —— 点击选项或预设后首帧即 100% 对齐,无偏左/卡顿;
 *  - ResizeObserver 监听容器与每个按钮尺寸变化,字体加载/换行变化后自动重测。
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
  ariaLabel?: string
  id?: string
}) {
  const n = options.length
  const idx = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null)

  useIsoLayoutEffect(() => {
    const measure = () => {
      const btn = buttonRefs.current[idx]
      if (!btn || !containerRef.current) return
      const left = btn.offsetLeft
      const top = btn.offsetTop
      const width = btn.offsetWidth
      const height = btn.offsetHeight
      setBox((prev) =>
        prev && prev.left === left && prev.top === top && prev.width === width && prev.height === height
          ? prev
          : { left, top, width, height },
      )
    }
    measure()
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure)
      if (containerRef.current) ro.observe(containerRef.current)
      for (const btn of buttonRefs.current) if (btn) ro.observe(btn)
    }
    window.addEventListener('resize', measure)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [idx, options, value])

  const indicatorStyle: React.CSSProperties = box
    ? {
        left: `${box.left}px`,
        top: `${box.top}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
        transition: 'none',
      }
    : {
        left: '0.25rem',
        width: `calc((100% - 0.5rem) / ${Math.max(1, n)})`,
        top: '0.25rem',
        bottom: '0.25rem',
        transform: `translateX(${idx * 100}%)`,
        transition: 'none',
      }

  return (
    <div
      ref={containerRef}
      id={id}
      role="group"
      aria-label={ariaLabel}
      data-active-index={idx}
      className="relative flex w-full gap-0 rounded-xl border border-hairline bg-canvas p-1 text-sm"
    >
      <div
        aria-hidden="true"
        data-segment-indicator="true"
        className="pointer-events-none absolute rounded-lg shadow-sm"
        style={{
          ...indicatorStyle,
          backgroundColor: 'rgb(var(--bg-card))',
          border: '1px solid rgb(var(--border))',
        }}
      />
      {options.map((o, i) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            ref={(el) => { buttonRefs.current[i] = el }}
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
