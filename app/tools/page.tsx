import type { Metadata } from 'next'
import Link from 'next/link'
import { CATEGORY_DEFINITIONS } from '@/lib/categories'
import { getCategoryCount } from '@/lib/category-tools'
import { getPublishedTools } from '@/lib/tools'
import { SITE_NAME, SITE_URL } from '@/lib/constants'
import { jsonLdStringify } from '@/lib/seo'
import { t, tc, type Locale } from '@/lib/i18n'

const absUrl = (p: string) => `${SITE_URL}${p}`

const title = 'All Tools by Category'
const description = `Browse ${getPublishedTools().length} free online tools on ${SITE_NAME}, organized into focused categories for finance, development, text, health, conversion, and more.`

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/tools/' },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    alternateLocale: ['es_ES', 'de_DE'],
    title: `${title} | ${SITE_NAME}`,
    description,
    url: `${SITE_URL}/tools/`,
    siteName: SITE_NAME,
    images: [{ url: '/og.png', width: 1200, height: 630, alt: `${SITE_NAME} — All Tools` }],
  },
  twitter: { card: 'summary_large_image', title: `${title} | ${SITE_NAME}`, description, images: ['/og.png'] },
}

const directoryCopy = {
  en: {
    hero: 'Choose a category to browse every tool. Each utility opens directly and requires no account.',
    categories: 'Tool Categories',
    browse: (count: number) => `Browse ${count} tools →`,
    seoTitle: 'One Toolbox for Everyday Tasks',
    seoP1: 'ToolHub brings calculators, converters, text utilities, and developer tools into one privacy-conscious directory. Category pages provide a complete, crawlable link to every tool.',
    seoP2: 'Most tools process inputs locally in your browser. Check each tool page for its formula, supported formats, limitations, and any network-dependent behavior.',
  },
  es: {
    hero: 'Elige una categoría para ver cada herramienta. Todas se abren directamente y no necesitan una cuenta.',
    categories: 'Categorías de herramientas',
    browse: (count: number) => `Explorar ${count} herramientas →`,
    seoTitle: 'Una caja de herramientas para las tareas diarias',
    seoP1: 'ToolHub reúne calculadoras, conversores, utilidades de texto y herramientas para desarrolladores en un directorio respetuoso con la privacidad. Cada categoría enlaza todas sus herramientas de forma rastreable.',
    seoP2: 'La mayoría de las herramientas procesa los datos localmente en tu navegador. Consulta cada página para conocer su fórmula, formatos, límites y cualquier comportamiento que requiera red.',
  },
  de: {
    hero: 'Wähle eine Kategorie, um alle Tools zu sehen. Jedes Werkzeug öffnet direkt und benötigt kein Konto.',
    categories: 'Tool-Kategorien',
    browse: (count: number) => `${count} Tools entdecken →`,
    seoTitle: 'Ein Werkzeugkasten für alltägliche Aufgaben',
    seoP1: 'ToolHub vereint Rechner, Umrechner, Text- und Entwicklerwerkzeuge in einem datenschutzbewussten Verzeichnis. Kategorieseiten verlinken jedes Tool vollständig und crawlbar.',
    seoP2: 'Die meisten Tools verarbeiten Eingaben lokal im Browser. Auf jeder Tool-Seite findest du Formeln, unterstützte Formate, Grenzen und mögliches netzwerkbasiertes Verhalten.',
  },
} satisfies Record<Locale, Record<string, string | ((count: number) => string)>>

export default function ToolsHubPage({ locale = 'en' }: { locale?: Locale }) {
  const copy = directoryCopy[locale]
  const categoryListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: copy.categories,
    url: absUrl('/tools/'),
    numberOfItems: CATEGORY_DEFINITIONS.length,
    itemListElement: CATEGORY_DEFINITIONS.map((definition, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: tc(locale, definition.category),
      url: absUrl(`/category/${definition.slug}/`),
    })),
  }

  return (
    <div className="container-page py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(categoryListJsonLd) }} />

      <header className="directory-heading mx-auto text-center">
        <h1>{t(locale, 'navAllTools')}</h1>
        <p>{copy.hero}</p>
        <p className="directory-count">{getPublishedTools().length} tools · {CATEGORY_DEFINITIONS.length} categories</p>
      </header>

      <nav aria-label={copy.categories} className="directory-category-grid">
        {CATEGORY_DEFINITIONS.map((definition) => {
          const count = getCategoryCount(definition.category)
          return (
            <Link key={definition.slug} href={`/category/${definition.slug}/`} className="directory-category-card">
              <span className="directory-category-title">{tc(locale, definition.category)}</span>
              <span className="directory-category-intro">{definition.intro[locale]}</span>
              <span className="directory-category-count">{copy.browse(count)}</span>
            </Link>
          )
        })}
      </nav>

      <section className="prose-content mt-16 max-w-3xl">
        <h2>{copy.seoTitle}</h2>
        <p>{copy.seoP1}</p>
        <p>{copy.seoP2}</p>
      </section>
    </div>
  )
}
