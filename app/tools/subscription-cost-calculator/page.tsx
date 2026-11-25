import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { SubscriptionCostCalculatorClient } from '@/components/calculators/SubscriptionCostCalculatorClient'
import { SubscriptionCostCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('subscription-cost-calculator')

export default function SubscriptionCostCalculatorPage() {
  const tool = getTool('subscription-cost-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('subscription-cost-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('subscription-cost-calculator')}>
        <SubscriptionCostCalculatorClient />
        <SubscriptionCostCalculatorContent />
      </ToolLayout>
    </>
  )
}
