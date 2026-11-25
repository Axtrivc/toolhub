import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { PtoAccrualCalculatorClient } from '@/components/calculators/PtoAccrualCalculatorClient'
import { PtoAccrualCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('pto-accrual-calculator')

export default function PtoAccrualCalculatorPage() {
  const tool = getTool('pto-accrual-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('pto-accrual-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('pto-accrual-calculator')}>
        <PtoAccrualCalculatorClient />
        <PtoAccrualCalculatorContent />
      </ToolLayout>
    </>
  )
}
