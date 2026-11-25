import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { DensityConverterClient } from '@/components/converters/DensityConverterClient'
import { DensityConverterContent } from './content'

export const metadata: Metadata = buildToolMetadata('density-converter')

export default function Page() {
  const tool = getTool('density-converter')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('density-converter')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('density-converter')}>
        <DensityConverterClient />
        <DensityConverterContent />
      </ToolLayout>
    </>
  )
}
