import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { AgeDifferenceCalculatorClient } from '@/components/calculators/AgeDifferenceCalculatorClient'
import { AgeDifferenceCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('age-difference-calculator')

export default function Page() {
  const tool = getTool('age-difference-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('age-difference-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('age-difference-calculator')}>
        <AgeDifferenceCalculatorClient />
        <AgeDifferenceCalculatorContent />
      </ToolLayout>
    </>
  )
}
