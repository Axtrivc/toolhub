import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { TriangleCalculatorClient } from '@/components/generators/TriangleCalculatorClient'
import { TriangleCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('triangle-calculator')

export default function Page() {
  const tool = getTool('triangle-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('triangle-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('triangle-calculator')}>
        <TriangleCalculatorClient />
        <TriangleCalculatorContent />
      </ToolLayout>
    </>
  )
}
