'use client'

/**
 * 收藏按钮 ❤️ —— 详情页顶层交互区
 *
 * 行为:
 *  - 点击切换收藏状态,实时同步 localStorage(经 useFavorites);
 *  - 已收藏显示实心红心 + "Saved",未收藏显示空心 + "Save";
 *  - 挂载前(favoritesReady=false)按"未收藏"渲染,避免 SSR/CSR 不一致(hydration 安全);
 *  - 触控友好(py-2 px-3),带 aria-pressed 与 title。
 *
 * 放在 ToolLayout 标题右侧;不影响工具本体,被 iframe 嵌入时隐藏。
 *
 * Like Burst — adapted from guanmo-ai/ui-moments (MIT):收藏时心形压缩回弹、
 * 主色光环外扩、8 颗火花放射;取消收藏只做轻微回缩。仅用户点击触发
 * (挂载/水合不播放),全部 WAAPI transform/opacity,reduced-motion 跳过。
 */

import { useRef } from 'react'
import { useFavorites } from '@/lib/useFavorites'
import { animateIfAllowed } from './motion/moments'

const SPARKS = 8
import { useApp } from './providers/AppProviders'
import { t } from '@/lib/i18n'

export function FavoriteButton({ slug, name }: { slug: string; name: string }) {
  const { isFavorite, toggleFavorite, favoritesReady } = useFavorites()
  const { locale } = useApp()

  // 挂载前统一按 false 渲染,保证 SSR 与首屏一致;挂载后才用真实状态
  const saved = favoritesReady ? isFavorite(slug) : false
  const heartRef = useRef<SVGSVGElement>(null)
  const ringRef = useRef<HTMLSpanElement>(null)
  const sparksRef = useRef<HTMLSpanElement>(null)

  const onToggle = () => {
    const willSave = !saved
    toggleFavorite(slug)
    animateIfAllowed(
      heartRef.current,
      willSave
        ? [{ transform: 'scale(1)' }, { transform: 'scale(.7)' }, { transform: 'scale(1.28)' }, { transform: 'scale(.95)' }, { transform: 'scale(1)' }]
        : [{ transform: 'scale(1)' }, { transform: 'scale(.82)' }, { transform: 'scale(1)' }],
      { duration: willSave ? 520 : 240, easing: 'ease-out' },
    )
    if (!willSave) return
    animateIfAllowed(ringRef.current, [{ transform: 'scale(.4)', opacity: 0.9 }, { transform: 'scale(1.6)', opacity: 0 }], {
      duration: 520,
      easing: 'cubic-bezier(.2,.7,.3,1)',
    })
    const sparks = sparksRef.current ? Array.from(sparksRef.current.children) : []
    sparks.forEach((spark, index) => {
      const angle = (index / sparks.length) * Math.PI * 2 + 0.2
      const distance = index % 2 ? 15 : 19
      animateIfAllowed(
        spark,
        [
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
          { transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) scale(.2)`, opacity: 0 },
        ],
        { duration: 560, delay: 60, easing: 'cubic-bezier(.15,.75,.3,1)' },
      )
    })
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={saved}
      aria-label={t(locale, saved ? 'favRemoveAria' : 'favAddAria', { name })}
      title={t(locale, saved ? 'favSavedTitle' : 'favSaveTitle')}
      className={`btn min-h-10 shrink-0 gap-1.5 rounded-lg border px-4 text-sm font-medium ${
        saved ? 'border-primary bg-primary/10 text-ink' : 'border-hairline bg-canvas text-ink hover:bg-surface-soft'
      }`}
    >
      {/* 实心 / 空心 心形随状态切换;光环 + 火花为纯装饰层 */}
      <span className="moment-like" aria-hidden="true">
        <span ref={ringRef} className="moment-like-ring" />
        <span ref={sparksRef} className="moment-like-sparks">
          {Array.from({ length: SPARKS }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      <svg
        ref={heartRef}
        className={`h-4 w-4 transition-colors ${saved ? 'text-primary' : ''}`}
        viewBox="0 0 24 24"
        fill={saved ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
        />
      </svg>
      </span>
      {/* 文案常显(含 <sm):self-start 防止父级移动端 flex-col 列布局把按钮
          拉伸成通栏(TS184 header flex flex-col gap-4),保持桌面同款紧凑胶囊 */}
      <span>{t(locale, saved ? 'favSaved' : 'favSave')}</span>
    </button>
  )
}
