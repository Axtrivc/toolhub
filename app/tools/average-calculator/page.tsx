import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { AverageCalculatorClient } from '@/components/calculators/AverageCalculatorClient'
import { AverageCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('average-calculator')

export default function AverageCalculatorPage() {
  const tool = getTool('average-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('average-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('average-calculator')}>
        <AverageCalculatorClient />
        <AverageCalculatorContent />
      </ToolLayout>
    </>
  )
}
