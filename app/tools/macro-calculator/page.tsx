import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { MacroCalculatorClient } from '@/components/calculators/MacroCalculatorClient'
import { MacroCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('macro-calculator')

export default function Page() {
  const tool = getTool('macro-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('macro-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('macro-calculator')}>
        <MacroCalculatorClient />
        <MacroCalculatorContent />
      </ToolLayout>
    </>
  )
}
