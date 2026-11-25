'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { uppercaseConverterL10n } from '@/lib/i18n/tools-l10n/uppercase-converter'

export const UppercaseConverterClient = makeTextTool({
  slug: 'uppercase-converter',
  l10n: uppercaseConverterL10n,
  inputLabel: 'Your text',
  outputLabel: 'UPPERCASE',
  placeholder: 'Type or paste text...',
  defaultInput: 'Hello World',
  transform: (t) => t.toUpperCase(),
  note: '🔤 Converts every letter to uppercase. Useful for titles, headings, and emphasis.',
})
