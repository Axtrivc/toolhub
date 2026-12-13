'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { LocaleLink as Link } from '@/components/LocaleLink'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { Boxes, Search, ShieldCheck, Terminal, TrendingUp, Zap } from 'lucide-react'
// 工具清单走轻量投影(lib/related-tools.ts,与注册表同序、展示/搜索字段齐全):
// 首页直接 import lib/tools 会把全量 SEO 注册表拖进首屏 bundle。
import { searchTools } from '@/lib/tool-search'
import type { ToolLink } from '@/components/NextToolsContext'
import { AdSlot } from '@/components/AdSlot'
import { ToolHubExplorer } from '@/components/workspace/ToolHubExplorer'
import { HomeSitemapHubs, HomeSitemapPopular } from '@/components/HomeSitemap'
import { HeroCodeWindow } from '@/components/home/HeroCodeWindow'
import { LiveBento } from '@/components/home/LiveBento'
import { useApp } from '@/components/providers/AppProviders'
import { t, tc, getToolName, withLocaleHref } from '@/lib/i18n'
import { getToolIcon } from '@/lib/tool-icons'
import { SmartIcon } from '@/components/SmartIcon'
import { scrollToSiteElement } from '@/lib/site-scroll'

// ─── 个性化工作台组件(零 SEO 价值、纯本地数据)→ 动态加载,首屏 bundle 最小化 ───
// ssr:false:内容来自 localStorage,静态导出的 HTML 无需占位;
// 挂载前返回 null,布局由后续区块自然承接。
const WorkspaceDashboard = dynamic(
  () => import('@/components/workspace/WorkspaceDashboard').then((m) => m.WorkspaceDashboard),
  { ssr: false },
)

/**
 * 首页客户端交互层。服务端 app/page.tsx 负责 metadata、JSON-LD 与 Sitemap 注入。
 */
export function HomeClient({ tools }: { tools: ToolLink[] }) {
  // 与 getPublishedTools() 同源同序(生成脚本保证),length/卡片/搜索结果完全一致
  const { locale } = useApp()

  // Hero 搜索词:下传给 ToolHubExplorer,非空时切到搜索扁平网格(100% 客户端响应)
  const [query, setQuery] = useState('')
  const router = useRouter()
  const searchContainerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchListId = useId()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [activeResult, setActiveResult] = useState(-1)

  const [index, setIndex] = useState<typeof import('@/lib/related-tools').toolLiteMeta | null>(null)
  const searching = Boolean(query.trim())
  const indexLoading = searching && !index
  useEffect(() => {
    if (searching && !index) import('@/lib/related-tools').then(m => setIndex(m.toolLiteMeta))
  }, [searching, index])
  const matches = useMemo(() => index && searching
    ? searchTools(Object.values(index), query, tools.length, locale) ?? []
    : [], [index, searching, query, tools.length, locale])
  const resultCount = matches.length
  const previewMatches = matches.slice(0, 6)

  useEffect(() => {
    if (!dropdownOpen) return
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!searchContainerRef.current?.contains(event.target as Node)) setDropdownOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsidePress)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress)
  }, [dropdownOpen])

  useEffect(() => {
    if (activeResult >= previewMatches.length) setActiveResult(previewMatches.length - 1)
  }, [activeResult, previewMatches.length])

  const scrollToResults = () => {
    setDropdownOpen(false)
    if (window.matchMedia('(pointer: coarse)').matches) searchInputRef.current?.blur()
    const target = document.getElementById('all-tools')
    if (target) scrollToSiteElement(target)
  }

  const openTool = (slug: string) => {
    setDropdownOpen(false)
    router.push(withLocaleHref(`/tools/${slug}/`, locale))
  }

  // 平台检测:搜索框 kbd 提示显示 ⌘K(Mac)还是 Ctrl K(Win/Linux)。
  // 客户端首帧后判定,SSR 默认 false,避免 hydration mismatch。
  const [isMac, setIsMac] = useState(false)
  useEffect(() => {
    setIsMac(
      typeof navigator !== 'undefined' &&
        /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent),
    )
    // WebSite SearchAction 的真实落点:?q= 直接恢复首页工具搜索状态。
    const initialQuery = new URLSearchParams(window.location.search).get('q')
    if (initialQuery) setQuery(initialQuery)
  }, [])

  // 点击 kbd 徽章 → 合成 ⌘K 键盘事件,复用 Header 的全局监听打开命令面板
  const openSearchPalette = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, cancelable: true }))
  }

  // 价值徽章组(Linear 式 mono 微标签):引擎数 / 即时本地计算 / 零服务器存储
  const valueBadges = [
    { icon: Boxes, text: t(locale, 'workspaceBadgeEngines', { count: tools.length }) },
    { icon: Zap, text: t(locale, 'workspaceBadgeInstant') },
    { icon: ShieldCheck, text: t(locale, 'workspaceBadgeZeroLogs') },
  ]

  return (
    <div className="bg-canvas text-ink">
      <section className="container-page py-12 md:pb-[72px] md:pt-[88px]">
        <div className="grid items-center gap-9 md:grid-cols-2 md:gap-14">
          <div className="min-w-0">
            <p className="mb-7 flex items-center gap-2.5 text-xs font-medium uppercase tracking-[1.5px] text-muted-ink">
              <span className="h-2 w-2 shrink-0 rounded-full bg-accent-teal" aria-hidden="true" />
              {t(locale, 'workspaceStatus')}
            </p>
            <h1 className={`font-serif text-[clamp(2.375rem,5vw,4rem)] font-normal leading-[1.05] tracking-[-.024em] ${locale === 'en' ? 'lowercase' : ''}`}>
              {t(locale, 'heroBadge', { count: tools.length })}{' '}{t(locale, 'heroTitle1')}
              {' '}<em className="font-normal">{t(locale, 'heroTitle2')}</em>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-body">{t(locale, 'heroSubtitle')}</p>
            <div ref={searchContainerRef} className="relative mt-8 max-w-xl">
              <Search className="pointer-events-none absolute left-3 top-[26px] h-4 w-4 -translate-y-1/2 text-body" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setDropdownOpen(Boolean(e.target.value.trim()))
                  setActiveResult(-1)
                }}
                onFocus={() => {
                  if (searching) setDropdownOpen(true)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && dropdownOpen) {
                    e.preventDefault()
                    setDropdownOpen(false)
                    setActiveResult(-1)
                    return
                  }
                  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && resultCount > 0) {
                    e.preventDefault()
                    setDropdownOpen(true)
                    setActiveResult((current) => {
                      if (e.key === 'ArrowDown') return (current + 1) % previewMatches.length
                      return current <= 0 ? previewMatches.length - 1 : current - 1
                    })
                    return
                  }
                  if (e.key === 'Enter' && query.trim() && !indexLoading) {
                    e.preventDefault()
                    const selected = dropdownOpen && activeResult >= 0 ? previewMatches[activeResult] : null
                    if (selected) openTool(selected.slug)
                    else if (resultCount > 0) scrollToResults()
                  }
                }}
                placeholder={t(locale, 'searchPlaceholder', { count: tools.length })}
                role="combobox"
                aria-label={t(locale, 'heroSearchLabel')}
                aria-autocomplete="list"
                aria-expanded={dropdownOpen && searching}
                aria-controls={searchListId}
                aria-activedescendant={dropdownOpen && activeResult >= 0 ? `${searchListId}-${activeResult}` : undefined}
                enterKeyHint="search"
                className="h-[52px] w-full rounded-xl border border-hairline bg-canvas pl-10 pr-3 text-base text-ink placeholder:text-muted-ink focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/15 sm:pr-20"
              />
              <button
                type="button"
                onClick={openSearchPalette}
                aria-label={t(locale, 'searchOpen')}
                title={t(locale, 'searchOpen')}
                className="absolute right-2 top-[26px] hidden -translate-y-1/2 items-center rounded border border-hairline bg-surface-soft px-2 py-0.5 font-mono text-xs text-body sm:inline-flex"
              >
                {isMac ? '⌘K' : 'Ctrl K'}
              </button>
              {dropdownOpen && searching && (
                <div
                  id={searchListId}
                  role="listbox"
                  aria-label={t(locale, 'heroSearchLabel')}
                  className="absolute inset-x-0 top-[calc(100%+8px)] z-30 max-h-[22rem] overflow-y-auto rounded-xl border border-hairline bg-card p-2 shadow-xl"
                >
                  {indexLoading ? (
                    <div className="px-3 py-4 text-sm text-body" role="status">{t(locale, 'heroSearchLoading')}</div>
                  ) : previewMatches.length === 0 ? (
                    <div className="px-3 py-4 text-sm text-body">{t(locale, 'noResults', { query: query.trim() })}</div>
                  ) : previewMatches.map((tool, resultIndex) => {
                    const name = getToolName(locale, tool.slug, tool.name)
                    return (
                      <Link
                        key={tool.slug}
                        id={`${searchListId}-${resultIndex}`}
                        role="option"
                        aria-selected={activeResult === resultIndex}
                        href={`/tools/${tool.slug}/`}
                        onClick={() => setDropdownOpen(false)}
                        onMouseEnter={() => setActiveResult(resultIndex)}
                        onFocus={() => setActiveResult(resultIndex)}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${activeResult === resultIndex ? 'bg-surface-card' : ''}`}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-soft text-ink" aria-hidden="true">
                          <SmartIcon icon={getToolIcon(tool)} className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-ink">{name}</span>
                          <span className="block truncate text-xs text-muted-ink">{tc(locale, tool.category)}</span>
                        </span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
            {/* 搜索实时反馈:匹配数 + 查看结果(滚到下方结果区)。
                旧版输入后无任何反馈,结果只在页面下方远处静默过滤。 */}
            {query.trim() !== '' && (
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <span className="text-body" role="status">
                  {indexLoading
                    ? t(locale, 'heroSearchLoading')
                    : t(locale, 'heroSearchResults', { count: resultCount })}
                </span>
                {!indexLoading && resultCount > 0 && (
                  <button
                    type="button"
                    onClick={scrollToResults}
                    className="font-medium text-brand-700 underline underline-offset-2 hover:text-primary dark:text-primary"
                  >
                    {t(locale, 'heroSearchViewResults')}
                  </button>
                )}
              </div>
            )}
            <div className="mt-7 flex flex-wrap items-center gap-2">
              {valueBadges.map(({ icon: Icon, text }) => (
                <span key={text} className="inline-flex items-center gap-1.5 rounded-full bg-surface-card px-3 py-1.5 text-xs text-body">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {text}
                </span>
              ))}
            </div>
          </div>

          <HeroCodeWindow status={t(locale, 'workspaceEyebrow')} />
        </div>
        <div className="mt-14"><WorkspaceDashboard tools={tools} /></div>
      </section>

      <div className="bg-surface-soft">
        <div className="container-page py-16 md:py-24">
          <LiveBento />
        </div>
      </div>

      <section id="all-tools" className="container-page scroll-mt-16 py-16 md:py-24">
        <h2 className="mb-8 font-serif text-4xl font-normal tracking-[-.02em] md:text-5xl">{t(locale, 'hubBackToThemes')}</h2>
        <ToolHubExplorer tools={tools} matches={matches} query={query} onQueryChange={setQuery} />
      </section>

      <section className="bg-surface-dark text-on-dark">
        <div className="container-page grid items-center gap-12 py-16 md:grid-cols-2 md:gap-14 md:py-24">
          <div>
            <h2 className="mb-5 font-serif text-4xl font-normal leading-tight tracking-[-.02em] text-on-dark md:text-5xl">{t(locale, 'seoWhyTitle')}</h2>
            <p className="leading-7 text-on-dark-soft">{t(locale, 'seoWhyBody1')}</p>
            <ul className="mt-7 space-y-4 border-t border-on-dark/10 pt-5">
              {([
                ['seoWhyPrivacy', 'seoWhyPrivacyBody'],
                ['seoWhyInstant', 'seoWhyInstantBody'],
                ['seoWhyNoFriction', 'seoWhyNoFrictionBody'],
              ] as const).map(([title, body]) => (
                <li key={title} className="text-sm leading-6 text-on-dark-soft">
                  <strong className="font-medium text-on-dark">{t(locale, title)}</strong>{t(locale, body)}
                </li>
              ))}
            </ul>
          </div>
          <div aria-hidden="true" className="min-w-0 overflow-hidden rounded-xl border border-on-dark/10 bg-dark-soft font-mono">
            <div className="flex items-center gap-2 border-b border-on-dark/10 px-5 py-4 text-xs text-on-dark-soft">
              <Terminal className="h-4 w-4" />loan-calculator
            </div>
            <pre className="overflow-x-auto p-6 text-[13px] leading-7 text-on-dark-soft" dir="ltr"><code>
              {'$ compute '}<span className="text-accent-teal">--local</span>{'\n\n'}
              <span className="text-accent-amber">monthly_payment</span>{'   400.76\n'}
              <span className="text-accent-amber">total_interest</span>{'  4,045.54\n'}
              <span className="text-accent-amber">total_paid</span>{'     24,045.54\n\n'}
              {'requests           '}<span className="text-accent-teal">0</span>{'\n'}
              {'uploaded           '}<span className="text-accent-teal">0 B</span>
            </code></pre>
          </div>
        </div>
      </section>

      <div className="container-page py-16 md:py-24">
        <a href="https://whatif.axtrivc.com" target="_blank" rel="noopener noreferrer"
          className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-xl bg-primary p-8 text-on-primary sm:flex-nowrap md:p-12">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-current/40">
            <TrendingUp className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-[1_1_15rem]">
            <span className="block font-serif text-3xl font-normal tracking-[-.015em] text-on-primary">{t(locale, 'whatifTitle')}</span>
            <span className="mt-1 block leading-relaxed">{t(locale, 'whatifBody')}</span>
          </span>
          <span className="shrink-0 rounded-lg bg-surface-dark px-5 py-2.5 text-sm font-medium text-on-dark">{t(locale, 'whatifCta')}</span>
        </a>
        <AdSlot slot="homepage-mid" format="horizontal" fullWidth />
      </div>

      <section className="bg-surface-soft">
        <div className="container-page py-16 md:py-24">
          <div className="prose-content mx-auto mb-8 max-w-3xl">
            <p>{t(locale, 'seoWhyBody2', { count: tools.length })}</p>
            <h2>{t(locale, 'seoBrowseTitle')}</h2>
            <p>
              {(() => {
                const fullDirLabel = t(locale, 'seoBrowseFullDir')
                const body = t(locale, 'seoBrowseBody', {
                  fullDir: fullDirLabel,
                  count: String(tools.length),
                })
                const [before, after = ''] = body.split(fullDirLabel)
                return (
                  <>
                    {before}
                    <Link href="/tools/">
                      <strong>{fullDirLabel}</strong>
                    </Link>
                    {after}
                  </>
                )
              })()}
            </p>
          </div>
          {/* 分类导航紧跟 Browse 标题段(旧版整张 sitemap 堆在两个标题段之后,
              两板块看上去只有标题没有内容) */}
          <HomeSitemapHubs tools={tools} />
          <div className="prose-content mx-auto mt-14 max-w-3xl">
            <h2>{t(locale, 'seoPopularTitle')}</h2>
            <p>{t(locale, 'seoPopularBody')}</p>
          </div>
          <HomeSitemapPopular tools={tools} />
        </div>
      </section>
    </div>
  )
}
