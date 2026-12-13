'use client'

/**
 * 主题切换 —— 玻璃胶囊开关(pill track + 滑动玻璃旋钮)。
 *
 * 视觉:浅色主题为珍珠/银色玻璃,深色主题为近黑底上的烟熏玻璃;旋钮在
 * 太阳(左)与月亮(右)之间滑动。切换途中旋钮先收缩、图标变成带香槟色
 * 细光晕的「日食环」,再在另一侧展开。
 *
 * Adapted from guanmo-ai/ui-moments (MIT): "Bloom Toggle"(太阳 8 条光芒依次
 * bloom 绽开)+ "Ink Switch"(点击时香槟色墨滴从旋钮晕开)。
 *  - 旋钮位置与图标形态全部由 html.dark 驱动(app/moments.css),ThemeInitScript
 *    在首帧前已设好 class:首屏即是正确位置与图标,加载时不播放动画;
 *  - 收缩/日食环只在点击时用 Web Animations 播放(animateIfAllowed),
 *    prefers-reduced-motion 下瞬时切换;
 *  - 只动 transform/opacity;外框尺寸固定(64×36),无布局位移;
 *  - role(button)/ aria-pressed / aria-label / title 与原实现一致。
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
  const bodyRef = useRef<HTMLSpanElement>(null)
  const iconRef = useRef<HTMLSpanElement>(null)
  const eclipseRef = useRef<HTMLSpanElement>(null)

  const onClick = () => {
    toggleTheme()
    const timing = momentTiming('ring', 'slide')
    // 旋钮收缩 → 展开(与 CSS 的滑动过渡同一时长)
    animateIfAllowed(
      bodyRef.current,
      [
        { transform: 'scale(1)' },
        { transform: 'scale(.8, .86)', offset: 0.45 },
        { transform: 'scale(1)' },
      ],
      timing,
    )
    // 图标在中段隐去,让位给日食环;形态切换(由 html.dark 驱动)藏在这段里
    animateIfAllowed(
      iconRef.current,
      [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(.6)', offset: 0.3 },
        { opacity: 0, transform: 'scale(.6)', offset: 0.62 },
        { opacity: 1, transform: 'scale(1)' },
      ],
      timing,
    )
    animateIfAllowed(
      eclipseRef.current,
      [
        { opacity: 0, transform: 'scale(.5)' },
        { opacity: 1, transform: 'scale(1)', offset: 0.35 },
        { opacity: 1, transform: 'scale(1)', offset: 0.58 },
        { opacity: 0, transform: 'scale(.7)' },
      ],
      timing,
    )
    animateIfAllowed(
      inkRef.current,
      [
        { transform: 'scale(0)', opacity: 1 },
        { transform: 'scale(.6)', opacity: 0.9, offset: 0.25 },
        { transform: 'scale(1.6)', opacity: 0 },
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
      className="moment-theme glass-toggle shrink-0"
    >
      {/* 轨道上的静态图标:左太阳、右月亮(被旋钮盖住的那一个即当前主题) */}
      <span className="glass-toggle-track" aria-hidden="true">
        <svg className="glass-toggle-hint glass-toggle-hint-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
          <circle cx="12" cy="12" r="4" />
          {RAYS.map((deg) => (
            <line key={deg} x1="12" y1="2.5" x2="12" y2="5" transform={`rotate(${deg} 12 12)`} />
          ))}
        </svg>
        <svg className="glass-toggle-hint glass-toggle-hint-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round">
          <path d="M20.5 13.4A8.5 8.5 0 1 1 10.6 3.5a6.6 6.6 0 0 0 9.9 9.9Z" />
        </svg>
      </span>

      <span className="glass-toggle-knob" aria-hidden="true">
        <span ref={bodyRef} className="glass-toggle-body">
          <span ref={inkRef} className="moment-theme-ink" />
          <span ref={eclipseRef} className="glass-toggle-eclipse" />
          <span ref={iconRef} className="glass-toggle-icon">
            {/* 浅色:太阳(实心圆 + 光芒);深色:实心月牙(圆被「咬」去一块) */}
            <svg viewBox="0 0 24 24" fill="none">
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
          </span>
        </span>
      </span>
    </button>
  )
}
