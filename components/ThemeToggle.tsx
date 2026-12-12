'use client'

/**
 * 主题切换按钮 —— sun/moon 形变图标。
 *
 * Adapted from guanmo-ai/ui-moments (MIT): "Bloom Toggle"(花瓣绕中心旋转放大
 * 绽开 → 这里是 8 条太阳光芒依次 bloom)+ "Ink Switch"(点击时主色墨滴从中心
 * 晕开)。
 *  - 图标形态由 html.dark 驱动(app/moments.css),ThemeInitScript 在首帧前已
 *    设好 class:首屏即是正确图标,加载时不播放动画,也不再有 SSR 默认 light
 *    导致的「先月亮后太阳」闪烁;
 *  - 只动 transform/opacity;按钮仍是 36px 圆形,尺寸/位置不变;
 *  - aria-label / title 与原实现一致;reduced-motion 下瞬时切换。
 */

import { useId, useRef } from 'react'
import { useApp } from './providers/AppProviders'
import { t } from '@/lib/i18n'
import { animateIfAllowed, momentTiming } from './motion/moments'

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]

export function ThemeToggle() {
  const { theme, toggleTheme, locale } = useApp()
  const isDark = theme === 'dark'
  const maskId = `theme-bite-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const inkRef = useRef<HTMLSpanElement>(null)

  const onClick = () => {
    toggleTheme()
    animateIfAllowed(
      inkRef.current,
      [
        { transform: 'scale(0)', opacity: 1 },
        { transform: 'scale(.55)', opacity: 1, offset: 0.2 },
        { transform: 'scale(1.4)', opacity: 0 },
      ],
      momentTiming('accent'),
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t(locale, 'themeToggle')}
      aria-pressed={isDark}
      title={isDark ? t(locale, 'themeLight') : t(locale, 'themeDark')}
      className="moment-theme flex h-9 w-9 items-center justify-center rounded-full border border-hairline text-body transition-colors hover:bg-surface-card"
    >
      <span ref={inkRef} className="moment-theme-ink" aria-hidden="true" />
      {/* 浅色主题显示月亮(点击切深色),深色主题显示太阳(点击切浅色) */}
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <mask id={maskId}>
          <rect x="-4" y="-4" width="32" height="32" fill="#fff" />
          <circle className="moment-theme-bite" cx="16.5" cy="7.5" r="7" fill="#000" />
        </mask>
        <circle
          className="moment-theme-core"
          cx="12"
          cy="12"
          r="9"
          fill="currentColor"
          mask={`url(#${maskId})`}
        />
        <g className="moment-theme-rays" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          {RAYS.map((deg, i) => (
            <line
              key={deg}
              x1="12"
              y1="1.6"
              x2="12"
              y2="3.6"
              style={{ ['--r' as string]: `${deg}deg`, ['--i' as string]: i }}
            />
          ))}
        </g>
      </svg>
    </button>
  )
}
