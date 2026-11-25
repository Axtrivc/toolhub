import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { SmokingCostCalculatorClient } from '@/components/calculators/SmokingCostCalculatorClient'
import { SmokingCostCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('smoking-cost-calculator')

export default function SmokingCostCalculatorPage() {
  const tool = getTool('smoking-cost-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('smoking-cost-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('smoking-cost-calculator')}>
        <SmokingCostCalculatorClient />
        <SmokingCostCalculatorContent />
      </ToolLayout>
    </>
  )
}
