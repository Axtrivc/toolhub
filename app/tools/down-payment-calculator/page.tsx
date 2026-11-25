import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { DownPaymentCalculatorClient } from '@/components/calculators/DownPaymentCalculatorClient'
import { DownPaymentCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('down-payment-calculator')

export default function Page() {
  const tool = getTool('down-payment-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('down-payment-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('down-payment-calculator')}>
        <DownPaymentCalculatorClient />
        <DownPaymentCalculatorContent />
      </ToolLayout>
    </>
  )
}
