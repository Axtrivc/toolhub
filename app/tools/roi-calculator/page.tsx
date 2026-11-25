import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { ROIcalculatorClient } from '@/components/calculators/ROIcalculatorClient'
import { ROIcalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('roi-calculator')

export default function Page() {
  const tool = getTool('roi-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('roi-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('roi-calculator')}>
        <ROIcalculatorClient />
        <ROIcalculatorContent />
      </ToolLayout>
    </>
  )
}
