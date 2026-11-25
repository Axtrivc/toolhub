import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { GymCostPerVisitCalculatorClient } from '@/components/calculators/GymCostPerVisitCalculatorClient'
import { GymCostPerVisitCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('gym-cost-per-visit-calculator')

export default function GymCostPerVisitCalculatorPage() {
  const tool = getTool('gym-cost-per-visit-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('gym-cost-per-visit-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('gym-cost-per-visit-calculator')}>
        <GymCostPerVisitCalculatorClient />
        <GymCostPerVisitCalculatorContent />
      </ToolLayout>
    </>
  )
}
