'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { reverseTextL10n } from '@/lib/i18n/tools-l10n/reverse-text'

export const ReverseTextClient = makeTextTool({
  slug: 'reverse-text',
  l10n: reverseTextL10n,
  inputLabel: 'Your text',
  outputLabel: 'Reversed',
  defaultInput: 'Hello World',
  transform: (t) => [...t].reverse().join(''),
  note: '🔁 Reverses all characters. Multi-codepoint emoji (ZWJ sequences, flags) and combining marks may split apart. Fun for puzzles and ciphers.',
})
