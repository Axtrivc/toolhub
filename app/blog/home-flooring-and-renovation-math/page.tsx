import { getArticleContent } from '@/lib/blog-article-content'
import { ArticleProvider } from '@/components/BlogArticleBody'
import type { Metadata } from 'next'
import { LocaleLink as Link } from '@/components/LocaleLink'
import { SITE_NAME, jsonLdStringify } from '@/lib/seo'
import { SITE_URL } from '@/lib/constants'
import { BlogArticleFooter } from '@/components/BlogArticleFooter'
import {
  BlogArticleByline,
  BlogArticleBody,
  BlogArticleTitle,
  BlogBackLabel,
  BlogCrumbBlog,
  BlogCrumbHome,
  BlogCrumbTitle,
  BlogReadTime,
} from '@/components/BlogArticleBody'

/**
 * Pillar #10:家居施工材料估算与损耗系数指南(三语正文 + 工具内链卡)。
 * 静态导出兼容:纯 server component;正文与页框文案(H1/面包屑/返回链接/阅读时长)
 * 交由 BlogArticleBody 系客户端组件跟随 locale 渲染(SSR 首帧英文)。
 */

const SLUG = '/blog/home-flooring-and-renovation-math/'
const PUBLISH_DATE = '2026-09-05'
const TITLE = 'The Contractor’s Guide to Material Estimating: Calculating Tile, Flooring, and Paint Waste Factors'
const DESC = 'The waste factor separates a DIY weekend from a third trip to the store: 10% straight-lay flooring, 15–20% diagonal tile, 350–400 ft² per gallon per coat, batch-number matching, and the 10–20% budget contingency.'

/** Short SERP title/description (≤50 / ≤160 chars); TITLE stays the on-page H1 and article headline. */
const SEO_TITLE = 'Flooring, Tile & Paint Waste Factor Guide'
const SEO_DESC = 'How much extra to buy: 10% for straight-lay flooring, 15–20% for diagonal tile, 350–400 ft² per gallon of paint, and a 10–20% budget contingency.'

export const metadata: Metadata = {
  title: SEO_TITLE,
  description: SEO_DESC,
  keywords: [
    'flooring waste factor',
    'tile waste percentage',
    'paint coverage per gallon',
    'how much flooring do i need',
    'renovation contingency budget',
    'material estimating',
  ],
  alternates: { canonical: SLUG },
  openGraph: {
    type: 'article',
    url: `${SITE_URL}${SLUG}`,
    title: SEO_TITLE,
    description: SEO_DESC,
    siteName: SITE_NAME,
    publishedTime: PUBLISH_DATE,
    modifiedTime: '2026-10-29',
    authors: [SITE_NAME],
    images: [{ url: '/og.png', width: 1200, height: 630, alt: TITLE }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SEO_TITLE,
    description: SEO_DESC,
    images: ['/og.png'],
  },
}

const articleJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: TITLE,
  description: SEO_DESC,
  datePublished: PUBLISH_DATE,
  dateModified: '2026-10-29',
  author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
  publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
  mainEntityOfPage: `${SITE_URL}${SLUG}`,
  url: `${SITE_URL}${SLUG}`,
  inLanguage: 'en',
  keywords: 'flooring calculator, tile waste factor, paint coverage, material estimating, renovation budget',
  about: [
    { '@type': 'Thing', name: 'Home improvement' },
    { '@type': 'Thing', name: 'Flooring' },
    { '@type': 'Thing', name: 'Paint' },
  ],
}

export default function RenovationMathPost() {
  return (
    <ArticleProvider article={getArticleContent('home-flooring-and-renovation-math')}>
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-8 sm:pb-24 sm:pt-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdStringify(articleJsonLd) }}
      />

      <div className="mb-6">
        <Link href="/" className="btn btn-secondary">
          <span aria-hidden="true">←</span> <BlogBackLabel />
        </Link>
      </div>

      <nav aria-label="Breadcrumb" className="mb-6 text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="text-brand-700 dark:text-brand-400">
              <BlogCrumbHome />
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/blog/" className="text-brand-700 dark:text-brand-400">
              <BlogCrumbBlog />
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" style={{ color: 'rgb(var(--text-muted))' }}>
            <BlogCrumbTitle />
          </li>
        </ol>
      </nav>

      <header className="border-b border-hairline pb-8">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
          <time dateTime={PUBLISH_DATE}>{PUBLISH_DATE}</time>
          <span aria-hidden="true">·</span>
          <BlogReadTime />
          <span aria-hidden="true">·</span>
          <BlogArticleByline />
        </div>
        <h1 className="font-serif text-4xl font-normal leading-[1.1] tracking-[-.5px] sm:text-5xl sm:tracking-[-1px]" style={{ color: 'rgb(var(--text))' }}>
          <BlogArticleTitle />
        </h1>
      </header>

      <article className="mx-auto max-w-3xl">
        <BlogArticleBody />
      </article>

      <BlogArticleFooter articleKey="home-flooring-and-renovation-math" />
    </div>
    </ArticleProvider>
  )
}
