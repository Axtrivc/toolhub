'use client'

import { LocaleLink as Link } from './LocaleLink'
// featured 轻量投影(lib/related-tools.ts 生成物):根 not-found 边界会打进
// 全站每个路由的客户端 chunk,从这里取数避免把全量 SEO 注册表拖进首屏。
import type { ToolLink } from './NextToolsContext'
import { t, getToolName, getToolShortIntro } from '@/lib/i18n'
import { useApp } from '@/components/providers/AppProviders'

/**
 * 404 页面 —— 客户端组件:
 * 界面文案(标题 / 说明 / 返回按钮)与工具卡片(name/shortIntro)
 * 均跟随当前语言,经 i18n helpers 取词,缺失回退英文原值。
 */
export default function NotFound({ popular }: { popular: ToolLink[] }) {
  const { locale } = useApp()
  // 文案承诺 "popular tools",渲染 curated featured 集而非注册表顺序前 6 个
  // (featuredLite 与 lib/tools.ts#getFeaturedTools 同源同序,由生成脚本保证)

  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center sm:py-24">
      <p className="font-serif text-7xl font-normal tracking-[-1.5px] text-primary">404</p>
      <h1 className="mt-3 font-serif text-4xl font-normal tracking-[-.5px] sm:text-5xl" style={{ color: 'rgb(var(--text))' }}>
        {t(locale, 'notFoundTitle')}
      </h1>
      <p className="mt-3 max-w-md" style={{ color: 'rgb(var(--text-muted))' }}>
        {t(locale, 'notFoundBody')}
      </p>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {popular.map((tool) => (
          <Link
            key={tool.slug}
            href={`/tools/${tool.slug}/`}
            className="rounded-xl border border-hairline bg-canvas p-5 text-left"
          >
            <div className="font-serif text-xl font-normal leading-tight" style={{ color: 'rgb(var(--text))' }}>
              {getToolName(locale, tool.slug, tool.name)}
            </div>
            <div className="mt-1 text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>
              {getToolShortIntro(locale, tool.slug, tool.shortIntro)}
            </div>
          </Link>
        ))}
      </div>

      <Link href="/" className="btn btn-primary mt-8">
        {t(locale, 'notFoundBack')}
      </Link>
    </div>
  )
}
