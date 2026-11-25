'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { jsonFormatterL10n } from '@/lib/i18n/tools-l10n/json-formatter'

/**
 * 第六批:数据格式转换工具
 * 全部用 makeTextTool,处理 CSV/JSON/TSV 等结构化文本
 */

// ── JSON 格式化(美化/压缩)──
export const JSONFormatterClient = makeTextTool({
  slug: 'json-formatter',
  l10n: jsonFormatterL10n,
  inputLabel: 'JSON (raw or minified)',
  outputLabel: 'Formatted JSON',
  defaultInput: '{"name":"John","age":30,"city":"NYC","skills":["js","css"]}',
  // >50k 字符时停顿 200ms 再格式化;>200k 字符仍直接走大小门控提示。
  largeInputDebounceChars: 50_000,
  largeInputDebounceMs: 200,
  // P-1 大输入防线:>200k 字符跳过同步 parse/stringify(会冻结 UI),走 ⚠️ 提示
  maxInputChars: 200_000,
  // 统计只留字符/行数:WORDS / READ TIME 是纯文本口径,对 JSON 没有意义
  stats: ['chars', 'lines'],
  // 格式化输出常为多行结构,输出框给 10 行(默认 6 行太矮)
  outputRows: 10,
  transform: (t) => {
    // 空输入是中性空状态,不要报 Invalid JSON(旧版空串会报 Unexpected end of JSON input)
    if (!t.trim()) return ''
    try {
      return JSON.stringify(JSON.parse(t), null, 2)
    } catch (e) {
      return `⚠️ Invalid JSON: ${(e as Error).message}`
    }
  },
  note: '🔧 Formats and pretty-prints JSON with 2-space indentation. Validates syntax — errors are reported with a message.',
})
