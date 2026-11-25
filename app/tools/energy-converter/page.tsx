import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { EnergyConverterClient } from '@/components/converters/EnergyConverterClient'
import { EnergyConverterContent } from './content'

export const metadata: Metadata = buildToolMetadata('energy-converter')

export default function Page() {
  const tool = getTool('energy-converter')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('energy-converter')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('energy-converter')}>
        <EnergyConverterClient />
        <EnergyConverterContent />
      </ToolLayout>
    </>
  )
}
