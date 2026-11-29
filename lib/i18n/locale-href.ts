import type { Locale } from '../i18n'

/** Preserve a tool's query/hash while carrying non-default locales across navigation. */
export function withLocaleHref(href: string, locale: Locale): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href
  const url = new URL(href, 'https://toolhub.local')
  if (locale === 'en') url.searchParams.delete('lang')
  else url.searchParams.set('lang', locale)
  return `${url.pathname}${url.search}${url.hash}`
}
