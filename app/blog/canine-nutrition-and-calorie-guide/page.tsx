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
 * Pillar #9:犬类营养 RER/MER 权威指南(三语正文 + 工具内链卡)。
 * 静态导出兼容:纯 server component;正文与页框文案(H1/面包屑/返回链接/阅读时长)
 * 交由 BlogArticleBody 系客户端组件跟随 locale 渲染(SSR 首帧英文)。
 */

const SLUG = '/blog/canine-nutrition-and-calorie-guide/'
const PUBLISH_DATE = '2026-09-05'
const TITLE = 'Veterinary Math for Dog Owners: Decoding RER, MER, and Accurate Daily Calorie Intake'
const DESC = 'Bag guidelines are written for intact, active, young dogs — yours probably isn’t. The RER = 70 × kg^0.75 baseline, MER life-stage multipliers from 3.0× puppies to 1.0× weight loss, the 10% treat rule, and the body condition score.'

/** Short SERP title/description (≤50 / ≤160 chars); TITLE stays the on-page H1 and article headline. */
const SEO_TITLE = 'Dog Calorie Guide: RER, MER & Daily Intake'
const SEO_DESC = 'How many calories does your dog need? RER = 70 × kg^0.75, MER life-stage multipliers, the 10% treat rule and body condition scoring, with a free calculator.'

export const metadata: Metadata = {
  title: SEO_TITLE,
  description: SEO_DESC,
  keywords: [
    'dog calorie calculator',
    'rer mer dog',
    'how much to feed my dog',
    'dog food grams per day',
    'body condition score dog',
    'dog human years',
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
  keywords: 'resting energy requirement, maintenance energy requirement, dog calories, body condition score, dog age',
  about: [
    { '@type': 'Thing', name: 'Dog nutrition' },
    { '@type': 'Thing', name: 'Veterinary medicine' },
    { '@type': 'Thing', name: 'Pet obesity' },
  ],
}

export default function CanineNutritionPost() {
  return (
    <ArticleProvider article={getArticleContent('canine-nutrition-and-calorie-guide')}>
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

      <BlogArticleFooter articleKey="canine-nutrition-and-calorie-guide" />
    </div>
    </ArticleProvider>
  )
}
