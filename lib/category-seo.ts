import type { Metadata } from 'next'
import { tc, type Locale } from './i18n'
import type { CategoryDefinition } from './categories'
import { getCategoryCount } from './category-tools'
import { SITE_NAME, SITE_URL } from './constants'

export function getCategorySeo(definition: CategoryDefinition, locale: Locale = 'en') {
  const count = getCategoryCount(definition.category)
  const label = tc(locale, definition.category)
  const suffix = locale === 'es' ? 'Herramientas online gratis' : locale === 'de' ? 'Kostenlose Online-Tools' : 'Free Online Tools'
  const countLabel = locale === 'es'
    ? `Explora ${count} herramientas gratuitas sin registro.`
    : locale === 'de'
      ? `Entdecke ${count} kostenlose Tools ohne Anmeldung.`
      : `Browse ${count} free tools with no signup.`
  return {
    label,
    title: `${label} - ${suffix}`,
    description: `${definition.intro[locale]} ${countLabel}`,
  }
}

export function buildCategoryMetadata(definition: CategoryDefinition, locale: Locale = 'en'): Metadata {
  const seo = getCategorySeo(definition, locale)
  const path = `/category/${definition.slug}/`
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url: `${SITE_URL}${path}`,
      siteName: SITE_NAME,
      title: seo.title,
      description: seo.description,
      images: [{ url: '/og.png', width: 1200, height: 630, alt: `${seo.label} — ${SITE_NAME}` }],
    },
    twitter: { card: 'summary_large_image', title: seo.title, description: seo.description, images: ['/og.png'] },
  }
}

export function categoryOgUrl(slug: string): string {
  return `${SITE_URL}/category/${slug}/`
}
