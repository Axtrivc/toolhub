import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { SlugToTitleClient } from '@/components/texttools/SlugToTitleClient'
import { SlugToTitleContent } from './content'

export const metadata: Metadata = buildToolMetadata('slug-to-title')

export default function Page() {
  const tool = getTool('slug-to-title')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('slug-to-title')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('slug-to-title')}>
        <SlugToTitleClient />
        <SlugToTitleContent />
      </ToolLayout>
    </>
  )
}
