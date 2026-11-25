import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { CreditCardMinimumCalculatorClient } from '@/components/calculators/CreditCardMinimumCalculatorClient'
import { CreditCardMinimumPaymentCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('credit-card-minimum-payment-calculator')

export default function Page() {
  const tool = getTool('credit-card-minimum-payment-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('credit-card-minimum-payment-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('credit-card-minimum-payment-calculator')}>
        <CreditCardMinimumCalculatorClient />
        <CreditCardMinimumPaymentCalculatorContent />
      </ToolLayout>
    </>
  )
}
