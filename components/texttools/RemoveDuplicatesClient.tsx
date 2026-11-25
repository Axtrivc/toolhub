'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { removeDuplicateLinesL10n } from '@/lib/i18n/tools-l10n/remove-duplicate-lines'

export const RemoveDuplicatesClient = makeTextTool({
  slug: 'remove-duplicate-lines',
  l10n: removeDuplicateLinesL10n,
  inputLabel: 'List (one item per line)',
  outputLabel: 'Unique items',
  defaultInput: 'apple\nbanana\napple\ncherry\nbanana\ndate',
  transform: (t) => {
    const lines = t.split(/\r?\n/)
    const seen = new Set<string>()
    const result: string[] = []
    for (const line of lines) {
      const trimmed = line.trim()
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed)
        result.push(trimmed)
      }
    }
    return result.join('\n')
  },
  note: '🗑️ Removes duplicate lines while preserving order. Lines are compared after trimming surrounding spaces; comparison is case-sensitive ("Apple" ≠ "apple"). Great for cleaning up lists.',
})
