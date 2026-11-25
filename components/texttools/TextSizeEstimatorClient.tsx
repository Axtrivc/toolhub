'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { countWords } from '@/lib/text-stats'
import { textSizeEstimatorL10n } from '@/lib/i18n/tools-l10n/text-size-estimator'

// ── 文本大小估算 ──
export const TextSizeEstimatorClient = makeTextTool({
  slug: 'text-size-estimator',
  l10n: textSizeEstimatorL10n,
  inputLabel: 'Your text',
  outputLabel: 'Size estimates',
  defaultInput: 'Hello, this is some sample text to measure.',
  transform: (t) => {
    const bytes = new Blob([t]).size
    return [
      `Bytes (UTF-8):     ${bytes}`,
      `Kilobytes (KB):    ${(bytes / 1024).toFixed(3)}`,
      `Characters:        ${[...t].length}`,
      `Words:             ${countWords(t)}`,
      `Lines:             ${t ? t.split(/\r?\n/).length : 0}`,
      // Base64 把 3 字节编成 4 字符,不足 3 字节用 = 填充到 4 的倍数:
      // 长度恒为 4 * ceil(bytes / 3)(1 字节 → 4,2 字节 → 4,3 字节 → 4)
      `Base64 size:       ${4 * Math.ceil(bytes / 3)}`,
    ].join('\n')
  },
  note: '📏 Estimates storage size in different units. Useful before storing text in databases or APIs.',
})
