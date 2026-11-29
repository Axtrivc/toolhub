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

import { getBlogPost } from '@/lib/blog-posts'
import { Disclaimer } from './Disclaimer'

export function loanArticleMetadata(slug: string): Metadata {
  const post = getBlogPost(slug)!
  const url = '/blog/' + slug + '/'
  return { title: post.title, description: post.description, alternates: { canonical: url },
    openGraph: { type: 'article', url, title: post.title, description: post.description, publishedTime: post.date, modifiedTime: post.modifiedAt ?? post.date } }
}

export function LoanArticle({ slug, sources }: { slug: string; sources: { title: string; url: string }[] }) {
  const post = getBlogPost(slug)!
  const articleJsonLd = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title,
    description: post.description, datePublished: post.date, dateModified: post.modifiedAt ?? post.date,
    author: { '@type': 'Organization', name: SITE_NAME }, mainEntityOfPage: SITE_URL + '/blog/' + slug + '/' }
  return (
    <ArticleProvider article={getArticleContent(slug)}>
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
          <time dateTime={post.date}>{post.date}</time>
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
        <ul className="prose-content">{sources.map((source) => <li key={source.url}><a href={source.url}>{source.title}</a></li>)}</ul>
        <Disclaimer tool={{ category: "Finance Calculators" }} />
      </article>

      <BlogArticleFooter articleKey={slug} />
    </div>
    </ArticleProvider>
  )
}
