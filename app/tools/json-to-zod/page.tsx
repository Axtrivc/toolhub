import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { JsonToZodClient } from '@/components/tools/JsonToZodClient'
import { JsonToZodContent } from './content'

export const metadata: Metadata = buildToolMetadata('json-to-zod')

export default function JsonToZodPage() {
  const tool = getTool('json-to-zod')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('json-to-zod')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('json-to-zod')}>
        <JsonToZodClient />
        <JsonToZodContent />
      </ToolLayout>
    </>
  )
}
