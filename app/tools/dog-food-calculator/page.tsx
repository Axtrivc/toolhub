import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { DogFoodCalculatorClient } from '@/components/calculators/DogFoodCalculatorClient'
import { DogFoodCalculatorContent } from './content'

export const metadata: Metadata = buildToolMetadata('dog-food-calculator')

export default function Page() {
  const tool = getTool('dog-food-calculator')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('dog-food-calculator')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('dog-food-calculator')}>
        <DogFoodCalculatorClient />
        <DogFoodCalculatorContent />
      </ToolLayout>
    </>
  )
}
