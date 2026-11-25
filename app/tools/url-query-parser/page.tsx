import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { URLQueryParserClient } from '@/components/texttools/URLQueryParserClient'
import { URLQueryParserContent } from './content'

export const metadata: Metadata = buildToolMetadata('url-query-parser')

export default function Page() {
  const tool = getTool('url-query-parser')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('url-query-parser')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('url-query-parser')}>
        <URLQueryParserClient />
        <URLQueryParserContent />
      </ToolLayout>
    </>
  )
}
