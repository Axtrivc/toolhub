import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { ScientificNotationCalculatorClient } from '@/components/calculators/ScientificNotationCalculatorClient'
import { ScientificNotationConverterContent } from './content'

export const metadata: Metadata = buildToolMetadata('scientific-notation-converter')

export default function Page() {
  const tool = getTool('scientific-notation-converter')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('scientific-notation-converter')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('scientific-notation-converter')}>
        <ScientificNotationCalculatorClient />
        <ScientificNotationConverterContent />
      </ToolLayout>
    </>
  )
}
