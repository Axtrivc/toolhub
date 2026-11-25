'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { textToBinaryL10n } from '@/lib/i18n/tools-l10n/text-to-binary'

export const TextToBinaryClient = makeTextTool({
  slug: 'text-to-binary',
  l10n: textToBinaryL10n,
  inputLabel: 'Text',
  outputLabel: 'Binary',
  defaultInput: 'Hi',
  // P-1 大输入防线:输出体积是输入的 ~9 倍,大文本下同步展开会明显卡顿
  maxInputChars: 200_000,
  transform: (s) => {
    // 按 UTF-8 字节编码(而非 UTF-16 码元),与 BinaryToText 互逆,支持中文/emoji
    const bytes = new TextEncoder().encode(s)
    return [...bytes].map((b) => b.toString(2).padStart(8, '0')).join(' ')
  },
  note: '💾 Converts text to UTF-8 binary — each character becomes one or more 8-bit bytes.',
})
