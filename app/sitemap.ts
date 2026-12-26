import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/constants'
import { getPublishedTools } from '@/lib/tools'
import { publishedBlogPosts } from '@/lib/blog-posts'
import { CATEGORY_DEFINITIONS } from '@/lib/categories'
import toolLastModified from '@/lib/generated/tool-lastmod.json'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const latestBlogUpdate = publishedBlogPosts.reduce(
    (latest, post) => (post.modifiedAt && post.modifiedAt > latest ? post.modifiedAt : latest),
    publishedBlogPosts[0]?.date ?? '2026-09-05',
  )
  const releaseDate = '2026-12-26'

  return [
    { url: `${SITE_URL}/`, lastModified: releaseDate },
    { url: `${SITE_URL}/tools/`, lastModified: releaseDate },
    { url: `${SITE_URL}/about/`, lastModified: releaseDate },
    { url: `${SITE_URL}/contact/`, lastModified: releaseDate },
    { url: `${SITE_URL}/privacy/`, lastModified: releaseDate },
    { url: `${SITE_URL}/terms/`, lastModified: releaseDate },
    { url: `${SITE_URL}/blog/`, lastModified: latestBlogUpdate },
    ...CATEGORY_DEFINITIONS.map((d) => ({
      url: `${SITE_URL}/category/${d.slug}/`,
      lastModified: releaseDate,
    })),
    ...publishedBlogPosts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}/`,
      lastModified: post.modifiedAt ?? post.date,
    })),
    ...getPublishedTools().filter((tool) => tool.indexable !== false).map((tool) => {
      const lastModified = (toolLastModified as Record<string, string>)[tool.slug] ?? releaseDate
      return { url: `${SITE_URL}/tools/${tool.slug}/`, lastModified }
    }),
  ]
}
