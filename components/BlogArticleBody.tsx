'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { useApp } from './providers/AppProviders'
import {
  howIBuiltToolHubArticle,
  type ArticleContent,
  type ArticleSection,
  type ArticleBlock,
} from '@/lib/i18n/blog-articles'
import { mortgageLoanCalculatorsArticle } from '@/lib/i18n/blog-article-finance'
import { mortgagePitiGuideArticle } from '@/lib/i18n/blog-article-mortgage-piti'
import { cashAllocationGuideArticle } from '@/lib/i18n/blog-article-cash-allocation'
import { firePlaybookArticle } from '@/lib/i18n/blog-article-fire-playbook'
import { saasEconomicsArticle } from '@/lib/i18n/blog-article-saas-economics'
import { webCryptoGuideArticle } from '@/lib/i18n/blog-article-web-crypto'
import { metabolismGuideArticle } from '@/lib/i18n/blog-article-metabolism'
import { llmPricingGuideArticle } from '@/lib/i18n/blog-article-llm-pricing'
import { pricingMathArticle } from '@/lib/i18n/blog-article-pricing-math'
import { canineNutritionArticle } from '@/lib/i18n/blog-article-canine-nutrition'
import { renovationMathArticle } from '@/lib/i18n/blog-article-renovation-math'
import { payoffBox, carTerms, ratePoint } from '@/lib/i18n/blog-article-loan-examples'
import type { Locale } from '@/lib/i18n'
import { t } from '@/lib/i18n'
import { SITE_NAME } from '@/lib/seo'

/**
 * 博客长文正文渲染器(客户端组件)。
 *
 * 为什么需要它:
 * - 博客文章页是 server component(为了导出 metadata + JSON-LD,SEO 字段英文稳定)。
 * - 正文要随 locale 切换,必须用客户端组件。
 * - 本组件接收 articleKey,从 lib/i18n/blog-articles.ts 取当前 locale 的完整内容,
 *   渲染 lead + sections[]。
 *
 * 内联 markdown 渲染:正文段落支持 **bold** / *italic* / `code` 三种标记,
 * 用正则切分字符串为 React 节点(不引入 markdown-it / remark 等依赖,
 * 因为正文受控、标记种类有限)。代码块走 { code: string } block,原样照录进 <pre><code>。
 *
 * 渲染目标:.prose-content 容器(与原 server component 一致,主题感知排版)。
 */

const ARTICLES: Record<string, Record<Locale, ArticleContent>> = {
  'reading-the-36-month-payoff-box': payoffBox,
  '36-48-or-60-months-on-the-same-car-loan': carTerms,
  'what-one-rate-point-does-to-a-loan': ratePoint,
  'how-i-built-toolhub': howIBuiltToolHubArticle,
  'mortgage-loan-calculators': mortgageLoanCalculatorsArticle,
  // ── Pillar 集群(2026-09-05 批次)──
  'mortgage-piti-and-amortization-guide': mortgagePitiGuideArticle,
  'hysa-vs-cd-wealth-building-guide': cashAllocationGuideArticle,
  'fire-movement-retire-early-playbook': firePlaybookArticle,
  'saas-unit-economics-cac-ltv-churn': saasEconomicsArticle,
  'client-side-cryptography-web-crypto-guide': webCryptoGuideArticle,
  'metabolism-fasting-and-calorie-deficit': metabolismGuideArticle,
  'llm-api-pricing-and-tokenomics': llmPricingGuideArticle,
  'pricing-strategies-margin-vs-markup': pricingMathArticle,
  'canine-nutrition-and-calorie-guide': canineNutritionArticle,
  'home-flooring-and-renovation-math': renovationMathArticle,
}

/**
 * 把内联 markdown 文本(**bold** / *italic* / `code`)渲染为 React 节点。
 *
 * 实现思路:用一个总正则按出现顺序匹配三种标记,split 出每段文本 + 标记类型,
 * 递归包成 <strong>/<em>/<code>。支持单段内多种标记混排(如 "**bold** and `code`")。
 */
function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  // 三种标记: **...**  *...*  `...`
  // 用捕获组区分类型;非贪婪匹配内部内容。
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g
  const out: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  let i = 0

  while ((match = pattern.exec(text)) !== null) {
    // 标记前的纯文本
    if (match.index > lastIndex) {
      out.push(text.slice(lastIndex, match.index))
    }
    const [full, , bold, italic, code] = match
    if (bold !== undefined) {
      out.push(<strong key={`${keyPrefix}-b-${i}`}>{bold}</strong>)
    } else if (italic !== undefined) {
      out.push(<em key={`${keyPrefix}-i-${i}`}>{italic}</em>)
    } else if (code !== undefined) {
      out.push(<code key={`${keyPrefix}-c-${i}`}>{code}</code>)
    } else {
      // 兜底:原样输出(理论上不会到这)
      out.push(full)
    }
    lastIndex = match.index + full.length
    i++
  }
  // 尾部纯文本
  if (lastIndex < text.length) {
    out.push(text.slice(lastIndex))
  }
  return out
}

/** 渲染单个 block */
function renderBlock(block: ArticleBlock, key: string): ReactNode {
  if (typeof block === 'string') {
    return <p key={key}>{renderInlineMarkdown(block, key)}</p>
  }
  if ('table' in block) {
    return <div key={key} className="overflow-x-auto"><table>
      <thead><tr>{block.table.headers.map((heading) => <th scope="col" key={heading}>{heading}</th>)}</tr></thead>
      <tbody>{block.table.rows.map((row) => <tr key={row[0]}>{row.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody>
    </table></div>
  }
  if ('code' in block) {
    return (
      <pre key={key}>
        <code>{block.code}</code>
      </pre>
    )
  }
  if ('heading' in block) {
    return <h3 key={key}>{block.heading}</h3>
  }
  if ('card' in block) {
    const { title, href, desc } = block.card
    return (
      <Link
        key={key}
        href={href}
        className="my-5 flex items-center gap-4 rounded-xl border border-hairline bg-card p-5 !no-underline"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-base font-medium" style={{ color: 'rgb(var(--text))' }}>
            {title}
          </span>
          <span className="mt-0.5 block text-sm" style={{ color: 'rgb(var(--text-muted))' }}>
            {desc}
          </span>
        </span>
        <span className="shrink-0 font-mono text-sm text-brand-700 dark:text-brand-400">
          →
        </span>
      </Link>
    )
  }
  // list
  return (
    <ul key={key}>
      {block.list.map((item, i) => (
        <li key={i}>{renderInlineMarkdown(item, `${key}-li-${i}`)}</li>
      ))}
    </ul>
  )
}

/** 渲染一个 section(H2 小标题 + 若干 block) */
function renderSection(section: ArticleSection, idx: number): ReactNode {
  return (
    <section key={idx}>
      <h2>{section.heading}</h2>
      {section.blocks.map((block, i) => renderBlock(block, `s${idx}-b${i}`))}
    </section>
  )
}

/** 文章 key,对应 ARTICLES 表的键 */
type ArticleKey = keyof typeof ARTICLES

interface BlogArticleBodyProps {
  /** 文章 key,对应 ARTICLES 表的键 */
  articleKey: ArticleKey
}

export function BlogArticleBody({ articleKey }: BlogArticleBodyProps) {
  const { locale } = useApp()
  const articleData = ARTICLES[articleKey]
  // 缺失整篇 → 回退 en
  const content: ArticleContent | undefined = articleData?.[locale] ?? articleData?.en

  if (!content) return null

  return (
    <>
      {/* 副标题 lead —— 与原 server component 的 <p className="mt-4 max-w-3xl text-lg leading-relaxed sm:text-xl"> 视觉一致 */}
      <p className="mt-4 max-w-3xl text-lg leading-relaxed sm:text-xl" style={{ color: 'rgb(var(--text-muted))' }}>
        {content.lead}
      </p>

      {/* 正文 sections —— 复用全站 .prose-content 排版(主题感知) */}
      <div className="prose-content mt-10 max-w-3xl">
        {content.sections.map((section, idx) => renderSection(section, idx))}
      </div>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 博客文章页"页框文案"本地化叶子组件(H1 / 面包屑 / 返回链接 / 阅读时长)
//
// 文章页 page.tsx 是 server component(metadata/JSON-LD 等 SEO 字段英文稳定,
// 绝不在此列),页框的可见文案与正文一样交给本文件的客户端组件按 locale 渲染。
// 标题/短标题/阅读分钟数来自数据层 ArticleContent(lib/i18n/blog-articles.ts);
// SSR 首帧 locale 默认 en,与正文渲染行为一致。
// ─────────────────────────────────────────────────────────────────────────────

/** 取当前 locale 下某篇文章的标题类元数据(整篇缺当前 locale → 回退 en) */
function useArticleMeta(articleKey: ArticleKey) {
  const { locale } = useApp()
  const articleData = ARTICLES[articleKey]
  const content: ArticleContent | undefined = articleData?.[locale] ?? articleData?.en
  return {
    title: content?.articleTitle[locale] ?? content?.articleTitle.en ?? '',
    crumbTitle: content?.breadcrumbTitle[locale] ?? content?.breadcrumbTitle.en ?? '',
    readMinutes: content?.readMinutes,
  }
}

/** 返回首页按钮文案("Back to ToolHub",箭头与按钮壳仍在 page.tsx) */
export function BlogBackLabel() {
  const { locale } = useApp()
  return <>{t(locale, 'blogBackToSite', { site: SITE_NAME })}</>
}

/** 面包屑"Home" */
export function BlogCrumbHome() {
  const { locale } = useApp()
  return <>{t(locale, 'toolHome')}</>
}

/** 面包屑"Blog" */
export function BlogCrumbBlog() {
  const { locale } = useApp()
  return <>{t(locale, 'navBlog')}</>
}

/** 面包屑当前页短标题(数据层 breadcrumbTitle) */
export function BlogCrumbTitle({ articleKey }: { articleKey: ArticleKey }) {
  const { crumbTitle } = useArticleMeta(articleKey)
  return <>{crumbTitle}</>
}

/** 文章 H1 标题(数据层 articleTitle;SEO 的 metadata/JSON-LD 标题仍由 page.tsx 英文提供) */
export function BlogArticleTitle({ articleKey }: { articleKey: ArticleKey }) {
  const { title } = useArticleMeta(articleKey)
  return <>{title}</>
}

/** 独立项目署名,与 About / Contact 的维护者口径一致。 */
export function BlogArticleByline({ updated }: { updated?: string }) {
  const { locale } = useApp()
  const bylines: Record<Locale, string> = {
    en: `By the ${SITE_NAME} maintainer`,

    es: `Por el responsable de ${SITE_NAME}`,
    de: `Vom ${SITE_NAME}-Betreuer`,
  }
  const updatedLabels: Record<Locale, string> = {
    en: 'Updated',

    es: 'Actualizado',
    de: 'Aktualisiert',
  }
  return <span>{bylines[locale]}{updated ? ` · ${updatedLabels[locale]} ${updated}` : ''}</span>
}

/** 阅读时长(数据层 readMinutes 按 locale 格式化:"9 min read" / "9 分钟阅读" / …) */
export function BlogReadTime({ articleKey }: { articleKey: ArticleKey }) {
  const { locale } = useApp()
  const { readMinutes } = useArticleMeta(articleKey)
  return (
    <span>
      {readMinutes === undefined ? '—' : t(locale, 'blogArticleReadTime', { count: readMinutes })}
    </span>
  )
}
