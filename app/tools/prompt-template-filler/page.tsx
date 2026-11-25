import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { PromptTemplateFillerClient } from '@/components/tools/PromptTemplateFillerClient'
import { PromptTemplateFillerContent } from './content'

export const metadata: Metadata = buildToolMetadata('prompt-template-filler')

export default function PromptTemplateFillerPage() {
  const tool = getTool('prompt-template-filler')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('prompt-template-filler')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('prompt-template-filler')}>
        <PromptTemplateFillerClient />
        <PromptTemplateFillerContent />
      </ToolLayout>
    </>
  )
}
