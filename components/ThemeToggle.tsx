'use client'

/**
 * 主题切换 —— 液态玻璃胶囊(clear glass pill over brushed metal)。
 *
 * 页眉背景是平的,玻璃没东西可「折射」,所以控件自带一块只在轨道内可见的
 * 拉丝金属波纹底板(.gt-metal,纯 CSS 渐变;浅色珍珠银、深色近黑上的香槟/古铜)。
 *  - 轨道:透明的凸起玻璃板,1px 亮边 + 内侧厚度阴影;
 *  - 旋钮:一块厚透镜。里面放同一块底板的副本,反向平移与轨道底板对齐
 *    (同一 --gt-x、同一过渡),放大 1.13×,再用 SVG feDisplacementMap
 *    (预计算的径向位移图,feImage data URI)在边缘把金属纹理「弯」过去;
 *    其上叠细高光边(左上强、右下弱)、底部内焦散、内侧边缘暗角。
 *  - 切换途中旋钮沿运动方向拉伸/压扁(液体感),图标让位给香槟色「日食环」,
 *    再在另一侧展开。
 *
 * Adapted from guanmo-ai/ui-moments (MIT): "Bloom Toggle"(太阳光芒依次绽开)
 * + "Ink Switch"(点击时香槟色墨滴从旋钮晕开)。
 *  - 位置与图标形态全部由 html.dark 驱动(app/theme-toggle.css),ThemeInitScript
 *    在首帧前已设好 class:首屏即是正确状态,加载时不播放动画;
 *  - 拉伸/日食环只在点击时用 Web Animations 播放(animateIfAllowed),
 *    prefers-reduced-motion 下瞬时切换;
 *  - 外框尺寸固定(84×36,与页眉其他按钮同高),无布局位移;
 *  - role(button)/ aria-pressed / aria-label / title 与原实现一致。
 */

import { useId, useRef } from 'react'
import { useApp } from './providers/AppProviders'
import { t } from '@/lib/i18n'
import { animateIfAllowed, momentTiming } from './motion/moments'
import { LENS_MAP_URI } from './themeToggleLensMap'

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]
/** Knob box in CSS px — must match --gt-kw / --gt-kh in app/theme-toggle.css. */
const KW = 40
const KH = 30

export function ThemeToggle() {
  const { theme, toggleTheme, locale } = useApp()
  const isDark = theme === 'dark'
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const maskId = `theme-bite-${uid}`
  const lensId = `theme-lens-${uid}`
  const inkRef = useRef<HTMLSpanElement>(null)
  const bodyRef = useRef<HTMLSpanElement>(null)
  const iconRef = useRef<HTMLSpanElement>(null)
  const eclipseRef = useRef<HTMLSpanElement>(null)

  const onClick = () => {
    // 方向:浅→深 旋钮向右(+1),深→浅 向左(-1)
    const dir = isDark ? -1 : 1
    toggleTheme()
    const timing = momentTiming('ring', 'slide')
    // 液体感:起步沿运动方向拉长压扁 → 中段收缩(日食)→ 落位轻微回弹
    animateIfAllowed(
      bodyRef.current,
      [
        { transform: 'translateX(0) scale(1, 1)' },
        { transform: `translateX(${dir * 1.5}px) scale(1.12, .88)`, offset: 0.3 },
        { transform: `translateX(${dir}px) scale(.9, .92)`, offset: 0.55 },
        { transform: `translateX(${-dir * 0.5}px) scale(1.04, .97)`, offset: 0.82 },
        { transform: 'translateX(0) scale(1, 1)' },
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
      {/* 透镜滤镜:边缘径向位移(预计算位移图)+ 轻微模糊(磨砂) */}
      <svg className="gt-filter-defs" aria-hidden="true" focusable="false">
        <filter
          id={lensId}
          x={-8}
          y={-8}
          width={KW + 16}
          height={KH + 16}
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feImage href={LENS_MAP_URI} x={0} y={0} width={KW} height={KH} preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale={10} xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation={0.4} />
        </filter>
      </svg>

      {/* 轨道:自带的拉丝金属底板 + 透明玻璃板 */}
      <span className="gt-slab" aria-hidden="true">
        <span className="gt-metal" />
      </span>
      {/* 轨道上的静态图标:左太阳、右月亮(被旋钮盖住的那一个即当前主题) */}
      <svg className="gt-hint gt-hint-sun" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
        <circle cx="12" cy="12" r="4" />
        {RAYS.map((deg) => (
          <line key={deg} x1="12" y1="2.5" x2="12" y2="5" transform={`rotate(${deg} 12 12)`} />
        ))}
      </svg>
      <svg className="gt-hint gt-hint-moon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round">
        <path d="M20.5 13.4A8.5 8.5 0 1 1 10.6 3.5a6.6 6.6 0 0 0 9.9 9.9Z" />
      </svg>

      <span className="glass-toggle-knob" aria-hidden="true">
        <span ref={bodyRef} className="glass-toggle-body">
          <span className="gt-lens">
            {/* 透镜里的底板副本:与轨道底板对齐,放大并在边缘折弯 */}
            <span className="gt-refract" style={{ filter: `url(#${lensId})` }}>
              <span className="gt-metal gt-metal-copy" />
            </span>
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
          <span className="gt-knob-rim" />
        </span>
      </span>
    </button>
  )
}
