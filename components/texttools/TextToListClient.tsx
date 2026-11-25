'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { textToListL10n } from '@/lib/i18n/tools-l10n/text-to-list'

// ── 文本转列表(每行加项目符号)──
export const TextToListClient = makeTextTool({
  slug: 'text-to-list',
  l10n: textToListL10n,
  inputLabel: 'Lines of text',
  outputLabel: 'Bulleted list',
  defaultInput: 'Apple\nBanana\nCherry',
  transform: (t) => {
    // 可选项目符号指令:文本末尾追加 " ||| -"/" ||| *"/" ||| 1."(数字编号);
    // 尾段不是合法指令时整段按正文处理,默认 •
    let body = t
    let bullet = '•'
    const sep = t.lastIndexOf('|||')
    if (sep !== -1) {
      const spec = t.slice(sep + 3).trim().toLowerCase()
      if (spec === '-' || spec === '*') {
        body = t.slice(0, sep)
        bullet = spec
      } else if (spec === '1.' || spec === '1' || spec === 'numbered' || spec === 'number') {
        body = t.slice(0, sep)
        bullet = '1.'
      }
    }
    return body
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l, n) => (bullet === '1.' ? `${n + 1}. ${l}` : `${bullet} ${l}`))
      .join('\n')
  },
  note: '📝 Adds a bullet (•) to each line. Append " ||| -", " ||| *", or " ||| 1." after the text to use hyphens, asterisks, or numbered items instead.',
})
