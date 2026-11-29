'use client'

/**
 * PinButton —— 工具卡片上的收藏开关(与详情页 FavoriteButton 共用数据与语义)
 *
 * 行为:
 *  - 点击切换保存状态,写入 useWorkspace(底层即 favorites store);
 *  - 未保存和已保存都常显心形图标,hover 只增强颜色而不控制可见性;
 *  - 挂载前(pinnedReady=false)按"未保存"渲染,hydration 安全;
 *  - 必须阻止事件冒泡:按钮常与卡片 Link 相邻,
 *    preventDefault + stopPropagation 双保险,点击收藏不触发跳转。
 */

import { Heart } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useWorkspace } from '@/hooks/useWorkspace'
import { useApp } from '@/components/providers/AppProviders'
import { t } from '@/lib/i18n'

interface PinButtonProps {
  slug: string
  /** 工具名(用于 aria-label 可读性) */
  name?: string
  className?: string
}

export function PinButton({ slug, name, className = '' }: PinButtonProps) {
  const { isPinned, togglePin, pinnedReady } = useWorkspace()
  const { locale } = useApp()

  // 挂载前统一按 false 渲染,保证 SSG 与首屏一致;挂载后才用真实状态
  const pinned = pinnedReady ? isPinned(slug) : false

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    togglePin(slug)
  }

  const label = t(locale, pinned ? 'favRemoveAria' : 'favAddAria', { name: name ?? '' })

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={pinned}
      aria-label={label}
      title={t(locale, pinned ? 'favSavedTitle' : 'favSaveTitle')}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border opacity-100 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 ${
        pinned
          ? 'border-primary bg-surface-card text-ink'
          : 'border-hairline bg-canvas text-muted-ink hover:text-ink'
      } ${className}`}
    >
      <Heart
        className={`h-4 w-4 transition-transform duration-200 ${pinned ? 'fill-current' : ''}`}
        aria-hidden="true"
      />
    </button>
  )
}
