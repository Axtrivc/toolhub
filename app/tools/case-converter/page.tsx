import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTool } from '@/lib/tools'
import { buildToolMetadata, buildToolJsonLd, jsonLdStringify } from '@/lib/seo'
import { ToolLayout } from '@/components/ToolLayout'
import { getToolL10nRecord } from '@/lib/i18n/tool-l10n'
import { CaseConverterClient } from '@/components/texttools/MergedConverters'

export const metadata: Metadata = buildToolMetadata('case-converter')

export default function Page() {
  const tool = getTool('case-converter')
  if (!tool) notFound()
  const jsonLd = buildToolJsonLd('case-converter')
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdStringify(jsonLd) }} />
      <ToolLayout tool={tool} l10n={getToolL10nRecord('case-converter')}>
        <CaseConverterClient />
        <section className="prose-content mt-10 max-w-3xl">
          <h2>Five case formats in one place</h2>
          <p>
            Switch between UPPERCASE, lowercase, Title Case, Sentence case, and Slug to Title without pasting
            your text into five separate tools. Each mode applies the same Unicode-aware word and sentence
            boundaries as the standalone converters it replaces, including keeping apostrophes inside words like
            &ldquo;don&apos;t&rdquo; intact in Title Case.
          </p>
          <h2>From URL slug back to a readable title</h2>
          <p>
            Slug to Title converts strings like <code>how-to-make-pancakes</code> or <code>my_first_post</code> into
            &ldquo;How To Make Pancakes&rdquo; and &ldquo;My First Post&rdquo; by turning hyphens and underscores into spaces,
            collapsing extra whitespace, and capitalizing each word.
          </p>
          <h2>Non-Latin scripts</h2>
          <p>
            Chinese, Japanese, Korean, and other scripts without letter case pass through unchanged. When a Title
            Case or Sentence case conversion would have no visible effect on CJK text, the result includes a short
            note saying so instead of silently doing nothing. Everything runs locally in your browser.
          </p>
        </section>
      </ToolLayout>
    </>
  )
}
