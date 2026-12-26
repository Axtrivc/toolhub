import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CATEGORY_DEFINITIONS, getCategoryBySlug } from '@/lib/categories'
import { getDirectoryTools } from '@/lib/category-tools'
import { buildCategoryMetadata, getCategorySeo } from '@/lib/category-seo'
import { jsonLdStringify } from '@/lib/seo'
import { SITE_URL } from '@/lib/constants'
import { getToolName, t, type Locale } from '@/lib/i18n'

interface CategoryPageProps {
  params: Promise<{ slug: string }>
  locale?: Locale
}

export const dynamicParams = false

const absUrl = (p: string) => `${SITE_URL}${p}`

export function generateStaticParams() {
  return CATEGORY_DEFINITIONS.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params
  const definition = getCategoryBySlug(slug)
  return definition ? buildCategoryMetadata(definition) : {}
}

export default async function CategoryPage({ params, locale = 'en' }: CategoryPageProps) {
  const { slug } = await params
  const definition = getCategoryBySlug(slug)
  if (!definition) notFound()

  const seo = getCategorySeo(definition, locale)
  const tools = getDirectoryTools(definition.category)
  const categoryPath = `/category/${definition.slug}/`
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: seo.label,
    url: absUrl(categoryPath),
    numberOfItems: tools.length,
    itemListElement: tools.map((tool, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: getToolName(locale, tool.slug, tool.name),
      url: absUrl(`/tools/${tool.slug}/`),
    })),
  }
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t(locale, 'toolHome'), item: absUrl('/') },
      { '@type': 'ListItem', position: 2, name: t(locale, 'navAllTools'), item: absUrl('/tools/') },
      { '@type': 'ListItem', position: 3, name: seo.label, item: absUrl(categoryPath) },
    ],
  }
  const countText = locale === 'es'
    ? `${tools.length} herramientas gratuitas · Sin registro`
    : locale === 'de'
      ? `${tools.length} kostenlose Tools · Ohne Anmeldung`
      : `${tools.length} free tools · No signup required`

  return (
    <div className="container-page py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(breadcrumbJsonLd) }} />

      <nav aria-label="Breadcrumb" className="mb-6 text-sm">
        <ol className="flex flex-wrap items-center gap-2">
          <li><Link href={'/'}>{t(locale, 'toolHome')}</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href={'/tools/'}>{t(locale, 'navAllTools')}</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{seo.label}</li>
        </ol>
      </nav>

      <header className="directory-heading">
        <h1>{seo.label}</h1>
        <p>{definition.intro[locale]}</p>
        <p className="directory-count">{countText}</p>
      </header>

      <ul className="category-tool-list">
        {tools.map((tool) => (
          <li key={tool.slug}>
            <Link href={`/tools/${tool.slug}/`} className="category-tool-link">
              <span className="category-tool-name">{getToolName(locale, tool.slug, tool.name)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
