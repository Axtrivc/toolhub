import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { TimeCardCalculatorClient } from '@/components/calculators/TimeCardCalculatorClient'
import { TimeCardCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('time-card-calculator')

export default function TimeCardCalculatorPage() {
  const tool = getTool('time-card-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('time-card-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('time-card-calculator')}>
        <TimeCardCalculatorClient />
        <TimeCardCalculatorContent />
      </ToolLayout>
    </>
  )
}
