'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { lowercaseConverterL10n } from '@/lib/i18n/tools-l10n/lowercase-converter'

export const LowercaseConverterClient = makeTextTool({
  slug: 'lowercase-converter',
  l10n: lowercaseConverterL10n,
  inputLabel: 'Your text',
  outputLabel: 'lowercase',
  placeholder: 'Type or paste text...',
  defaultInput: 'Hello World',
  transform: (t) => t.toLowerCase(),
  note: '🔡 Converts every letter to lowercase. Useful for emails, URLs, and code.',
})
