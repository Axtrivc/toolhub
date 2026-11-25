'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { slugToTitleL10n } from '@/lib/i18n/tools-l10n/slug-to-title'

/** 词首大写辅助:撇号(' 与 ’ U+2019)不算词边界 —— "don't" 不会变成 "Don'T" */
function titleCaseWords(t: string): string {
  return t.replace(
    /(^|[^\p{L}\p{N}_'\u2019])(\p{L})/gu,
    (_m, p1: string, p2: string) => p1 + p2.toUpperCase(),
  )
}

// ── Slug → Title(反转 slug generator)──
export const SlugToTitleClient = makeTextTool({
  slug: 'slug-to-title',
  l10n: slugToTitleL10n,
  inputLabel: 'URL slug',
  outputLabel: 'Title',
  defaultInput: 'how-to-make-pancakes',
  transform: (s) =>
    titleCaseWords(
      s
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    ),
  note: '🔤 Reverses URL slugs back to readable titles. Replaces hyphens and underscores with spaces and capitalizes words.',
})
