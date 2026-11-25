'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { characterFrequencyL10n } from '@/lib/i18n/tools-l10n/character-frequency'

// ── 字符频率统计 ──
export const CharacterFrequencyClient = makeTextTool({
  slug: 'character-frequency',
  l10n: characterFrequencyL10n,
  inputLabel: 'Text to analyze',
  outputLabel: 'Character frequency',
  defaultInput: 'hello world',
  transform: (t) => {
    const counts: Record<string, number> = {}
    for (const ch of t) {
      if (ch.trim()) counts[ch] = (counts[ch] || 0) + 1
    }
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
    return sorted.map(([ch, n]) => `'${ch}'  →  ${n}`).join('\n')
  },
  note: '📊 Counts occurrences of each character, sorted by frequency. Useful for cryptanalysis and writing analysis.',
})
