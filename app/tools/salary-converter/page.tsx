import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { SalaryConverterClient } from '@/components/calculators/SalaryConverterClient'
import { SalaryConverterContent } from './content'

export const metadata: Metadata = buildToolMetadata('salary-converter')

export default function Page() {
  const tool = getTool('salary-converter')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('salary-converter')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('salary-converter')}>
        <SalaryConverterClient />
        <SalaryConverterContent />
      </ToolLayout>
    </>
  )
}
