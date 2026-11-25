import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { ZodiacSignCalculatorClient } from '@/components/calculators/ZodiacSignCalculatorClient'
import { ZodiacSignCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('zodiac-sign-calculator')

export default function ZodiacSignCalculatorPage() {
  const tool = getTool('zodiac-sign-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('zodiac-sign-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('zodiac-sign-calculator')}>
        <ZodiacSignCalculatorClient />
        <ZodiacSignCalculatorContent />
      </ToolLayout>
    </>
  )
}
