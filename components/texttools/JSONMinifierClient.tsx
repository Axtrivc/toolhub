'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { jsonMinifierL10n } from '@/lib/i18n/tools-l10n/json-minifier'

// ── JSON 压缩(minify)──
export const JSONMinifierClient = makeTextTool({
  slug: 'json-minifier',
  l10n: jsonMinifierL10n,
  inputLabel: 'JSON (formatted)',
  outputLabel: 'Minified JSON',
  defaultInput: '{\n  "name": "John",\n  "age": 30\n}',
  maxInputChars: 200_000,
  transform: (t) => {
    // 空输入是中性空状态,不要报 Invalid JSON(与 JSON 格式化同款问题)
    if (!t.trim()) return ''
    try {
      return JSON.stringify(JSON.parse(t))
    } catch (e) {
      return `⚠️ Invalid JSON: ${(e as Error).message}`
    }
  },
  note: '📦 Removes all whitespace to minimize JSON size. For API payloads and storage.',
})
