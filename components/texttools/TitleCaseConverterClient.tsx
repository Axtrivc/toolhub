'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { hasCJK } from '@/lib/text-stats'
import { titleCaseConverterL10n } from '@/lib/i18n/tools-l10n/title-case-converter'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'title-case-converter': titleCaseConverterL10n })

/**
 * 批量文本工具 - 除 FindReplaceClient 外全部用 makeTextTool 工厂,每个仅需一个 transform 函数
 */

/** 词首大写辅助:撇号(' 与 ’ U+2019)不算词边界 —— "don't" 不会变成 "Don'T" */
function titleCaseWords(t: string): string {
  return t.replace(
    /(^|[^\p{L}\p{N}_'\u2019])(\p{L})/gu,
    (_m, p1: string, p2: string) => p1 + p2.toUpperCase(),
  )
}

export const TitleCaseConverterClient = makeTextTool({
  slug: 'title-case-converter',
  l10n: titleCaseConverterL10n,
  inputLabel: 'Your text',
  outputLabel: 'Title Case',
  defaultInput: 'the quick brown fox',
  transform: (t, locale) => {
    // Unicode 感知的词首大写(titleCaseWords):\b\w 会把「ñ 后的 o」当词首(EspañOl),
    // 且撇号不算词边界,"don't" 保持 "Don't" 而非 "Don'T"
    const out = titleCaseWords(t.toLowerCase())
    // 纯中文无大小写概念:明确提示而非静默无效果
    if (out === t && hasCJK(t)) {
      return t + '\n\n' + tui('title-case-converter', locale, 'cjkNoEffectNote', 'ℹ️ Case conversion only affects Latin letters — Chinese characters are unchanged.')
    }
    return out
  },
  note: '📝 Capitalizes the first letter of each word. Ideal for titles and headings.',
})
