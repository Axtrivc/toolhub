'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { removeLineBreaksL10n } from '@/lib/i18n/tools-l10n/remove-line-breaks'

export const RemoveLineBreaksClient = makeTextTool({
  slug: 'remove-line-breaks',
  l10n: removeLineBreaksL10n,
  inputLabel: 'Your text',
  outputLabel: 'Single line',
  defaultInput: 'This text\nspans multiple\nlines.',
  transform: (t) => t.replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim(),
  note: '📝 Removes all line breaks and joins text into a single line.',
})
