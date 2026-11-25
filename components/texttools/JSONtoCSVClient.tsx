'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { jsonToCsvL10n } from '@/lib/i18n/tools-l10n/json-to-csv'

// ── JSON 转 CSV ──
export const JSONtoCSVClient = makeTextTool({
  slug: 'json-to-csv',
  l10n: jsonToCsvL10n,
  inputLabel: 'JSON array of objects',
  outputLabel: 'CSV',
  defaultInput: '[{"name":"John","age":30},{"name":"Jane","age":25}]',
  maxInputChars: 200_000,
  transform: (t) => {
    try {
      const data = JSON.parse(t)
      if (!Array.isArray(data) || data.length === 0) return '⚠️ Need a non-empty JSON array'
      // 表头取所有对象 key 的并集(保序):只取 data[0] 会丢弃后续对象多出的字段
      const headers: string[] = []
      for (const row of data) {
        if (row && typeof row === 'object' && !Array.isArray(row)) {
          for (const k of Object.keys(row)) {
            if (!headers.includes(k)) headers.push(k)
          }
        }
      }
      // 嵌套 object/array 值先 JSON.stringify 再走转义,避免输出 "[object Object]"
      const escape = (s: unknown) => {
        const str = s !== null && typeof s === 'object' ? JSON.stringify(s) : String(s)
        return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
      }
      const lines = [headers.join(',')]
      for (const row of data) {
        const obj = (row && typeof row === 'object' && !Array.isArray(row) ? row : {}) as Record<string, unknown>
        lines.push(headers.map((h) => escape(obj[h] ?? '')).join(','))
      }
      return lines.join('\n')
    } catch (e) {
      return `⚠️ Invalid JSON: ${(e as Error).message}`
    }
  },
  note: '🔄 Converts a JSON array of objects to CSV. Handles commas and quotes with proper escaping. Nested objects and arrays are emitted as JSON strings. Keys that only appear in later objects are kept in the header union.',
})
