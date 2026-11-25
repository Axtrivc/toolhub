'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { hasCJK } from '@/lib/text-stats'
import { sentenceCaseConverterL10n } from '@/lib/i18n/tools-l10n/sentence-case-converter'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'sentence-case-converter': sentenceCaseConverterL10n })

export const SentenceCaseConverterClient = makeTextTool({
  slug: 'sentence-case-converter',
  l10n: sentenceCaseConverterL10n,
  inputLabel: 'Your text',
  outputLabel: 'Sentence case',
  defaultInput: 'hello. my name is john. how are you?',
  transform: (t, locale) => {
    let out = t.toLowerCase()
    // 句末标点扩展中文全角(。！?),中文句读后的拉丁词也能触发句首大写;
    // 词首用 \p{L} 匹配,带变音符的首字母(é/ñ/ü)也能正确大写
    out = out.replace(/(^\s*\p{L}|[.!?。！？]\s*\p{L})/gu, (c) => c.toUpperCase())
    if (out === t && hasCJK(t)) {
      return t + '\n\n' + tui('sentence-case-converter', locale, 'cjkNoEffectNote', 'ℹ️ Case conversion only affects Latin letters — Chinese characters are unchanged.')
    }
    return out
  },
  note: '✍️ Capitalizes the first letter of each sentence. Fix proper nouns manually for best results.',
})
