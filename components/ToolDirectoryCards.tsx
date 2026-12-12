'use client'

// Adapted from guanmo-ai/ui-moments (MIT) — Ripple Pad.

import { useEffect, useRef, useState } from 'react'
import { categoryAnchor } from '@/lib/category-anchor'
import { LocaleLink as Link } from '@/components/LocaleLink'
import type { ToolMeta } from '@/lib/tool-types'
import { getToolIcon } from '@/lib/tool-icons'
import { SmartIcon } from '@/components/SmartIcon'
import { useApp } from '@/components/providers/AppProviders'
import { t, tc, getToolName, getToolShortIntro } from '@/lib/i18n'

/**
 * 工具目录页(/tools/)的单张工具卡 + 分类标题:
 * 服务端 page.tsx 是静态组件拿不到 locale,故卡片文案(name/shortIntro/category)
 * 由本客户端组件经 i18n helpers 取当前语言,缺失回退英文原值。
 */
export function ToolDirectoryCard({ tool }: { tool: ToolMeta }) {
  const { locale } = useApp()
  const name = getToolName(locale, tool.slug, tool.name)
  const intro = getToolShortIntro(locale, tool.slug, tool.shortIntro)
  // 供目录页过滤框使用:英文原名 + 当前语言名 + 简介 + 分类 + slug,统一小写
  const haystack = [tool.name, name, tool.shortIntro, intro, tool.category, tc(locale, tool.category), tool.slug.replace(/-/g, ' ')]
    .join(' ')
    .toLowerCase()
  return (
    <Link
      href={`/tools/${tool.slug}/`}
      data-tool-card=""
      data-search={haystack}
      className="moment-card flex min-w-0 flex-col gap-2 rounded-xl border border-hairline bg-card p-5 text-ink [&[hidden]]:hidden"
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-card text-ink"
          aria-hidden="true"
        >
          <SmartIcon icon={getToolIcon(tool)} className="h-5 w-5" />
        </span>
        <span
          className="rounded-full bg-surface-card px-2.5 py-1 text-right text-xs leading-snug text-body"
        >
          {tc(locale, tool.category)}
        </span>
      </div>
      <h3
        className="mt-2 font-serif text-[1.75rem] font-normal leading-tight tracking-[-.3px] text-ink [overflow-wrap:anywhere] hyphens-auto"
      >
        {name}
      </h3>
      <p className="text-sm leading-6 text-body">
        {intro}
      </p>
    </Link>
  )
}

/** 分类分组标题(含本地化分类名与数量) */
export function ToolDirectoryHeading({
  category,
  count,
}: {
  category: string
  count: number
}) {
  const { locale } = useApp()
  return (
    <h2 className="mb-6 border-t border-hairline pt-5 font-serif text-4xl font-normal tracking-[-.5px] text-ink">
      {tc(locale, category)}
      <span className="ml-3 inline-block align-middle rounded-full bg-surface-card px-3 py-1 font-sans text-xs font-medium tracking-normal text-body">
        {count}
      </span>
    </h2>
  )
}

/** 目录页 hero 说明段 */
export function ToolDirectoryHeroBody({ count }: { count: number }) {
  const { locale } = useApp()
  return <p className="mt-5 text-lg leading-relaxed text-body">{t(locale, 'toolsDirHeroBody', { count })}</p>
}

/** 目录页 H1(客户端取当前语言,复用 navAllTools;SSR 恒英文,SEO 标题由 metadata 保证) */
export function ToolDirectoryTitle() {
  const { locale } = useApp()
  return (
    <h1 className="font-serif text-[clamp(2.375rem,5vw,4rem)] font-normal leading-[1.05] tracking-[-.024em] text-ink">
      {t(locale, 'navAllTools')}
    </h1>
  )
}

/**
 * 分类胶囊导航:点击回首页并选中该分类(与首页交互一致)。
 * 分类名经 tc() 本地化;数量为该分类工具数。
 */
export function ToolCategoryPills({ categories }: { categories: Array<[string, number]> }) {
  const { locale } = useApp()
  return (
    <nav
      className="mb-6 flex flex-wrap gap-1 border-y border-hairline py-4"
      aria-label="Tool categories"
    >
      {categories.map(([category, count]) => (
        <Link
          key={category}
          href={`/tools/#${categoryAnchor(category)}`}
          className="rounded-lg px-3 py-2 text-sm font-medium text-body hover:bg-surface-card hover:text-ink"
        >
          {tc(locale, category)} ({count})
        </Link>
      ))}
    </nav>
  )
}

/** 编辑距离(仅用于短词的拼写容错,如 morgage → mortgage) */
function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j]
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return dp[b.length]
}

/** 单个关键词是否命中:子串优先,4 个字母以上的词允许 1 处拼写错误 */
function tokenMatches(haystack: string, words: string[], token: string): boolean {
  if (haystack.includes(token)) return true
  if (token.length < 4) return false
  return words.some((w) => editDistance(w, token) <= 1)
}

/**
 * 目录页过滤框:在服务端渲染好的全量卡片上做客户端显隐,
 * 不改 SSR 输出(爬虫仍看到全部 351 张卡片),只切换 hidden。
 * 支持 / 键聚焦、Esc 清空,并在没有结果时给出出口。
 */
export function ToolDirectoryFilter({ total }: { total: number }) {
  const { locale } = useApp()
  const [query, setQuery] = useState('')
  const [visible, setVisible] = useState(total)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
    let shown = 0
    document.querySelectorAll<HTMLElement>('[data-tool-section]').forEach((section) => {
      let inSection = 0
      section.querySelectorAll<HTMLElement>('[data-tool-card]').forEach((card) => {
        const hay = card.dataset.search ?? ''
        const words = tokens.length ? hay.split(/[^a-z0-9\u00c0-\u024f]+/) : []
        const ok = tokens.every((tk) => tokenMatches(hay, words, tk))
        card.hidden = !ok
        if (ok) inSection++
      })
      section.hidden = inSection === 0
      shown += inSection
    })
    setVisible(shown)
  }, [query, locale])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (e.key === '/' && !typing) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="mb-8">
      <label htmlFor="tool-filter" className="sr-only">
        {t(locale, 'searchPlaceholder', { count: total })}
      </label>
      <input
        ref={inputRef}
        id="tool-filter"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setQuery('')
        }}
        placeholder={t(locale, 'searchPlaceholder', { count: total })}
        autoComplete="off"
        spellCheck={false}
        className="w-full rounded-xl border border-hairline bg-card px-4 py-3 text-base text-ink placeholder:text-muted-ink focus:outline-none focus:ring-2 focus:ring-primary"
      />
      <p className="mt-2 text-sm text-body" aria-live="polite">
        {query.trim()
          ? visible > 0
            ? t(locale, 'searchMatchesCount', { count: visible })
            : t(locale, 'searchNoResults')
          : null}
      </p>
    </div>
  )
}
