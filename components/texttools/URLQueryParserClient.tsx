'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { urlQueryParserL10n } from '@/lib/i18n/tools-l10n/url-query-parser'

/** 第七批:开发者 + 文本工具 7 个 */

// ── URL 查询字符串解析 ──
export const URLQueryParserClient = makeTextTool({
  slug: 'url-query-parser',
  l10n: urlQueryParserL10n,
  inputLabel: 'URL with query string',
  outputLabel: 'Parsed query parameters',
  defaultInput: 'https://example.com/search?q=hello&page=2&sort=desc',
  transform: (t) => {
    try {
      const qIndex = t.indexOf('?')
      // 裸绝对 URL(scheme://host,无 ?)查询串为空:R3 记录的"整条 URL 当 key"
      // 是误导性输出,直接返回空对象(原始 query 文本如 "?a=1" 或 "a=1&b=2" 不受影响)
      if (qIndex === -1 && /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(t.trim())) return JSON.stringify({}, null, 2)
      let query = qIndex >= 0 ? t.slice(qIndex + 1) : t
      // #fragment 不是查询串的一部分:剥掉 ? 之后出现的首个 # 及其后内容
      // (无 ? 的纯锚点 URL 同样只去掉锚点,不会把 fragment 混进参数)
      const hashIndex = query.indexOf('#')
      if (hashIndex >= 0) query = query.slice(0, hashIndex)
      const params = new URLSearchParams(query)
      // 重复 key 聚合成数组,而不是静默保留最后一个
      const obj: Record<string, string | string[]> = {}
      params.forEach((val, key) => {
        const prev = obj[key]
        if (prev === undefined) obj[key] = val
        else obj[key] = Array.isArray(prev) ? [...prev, val] : [prev, val]
      })
      return JSON.stringify(obj, null, 2)
    } catch {
      return '⚠️ Could not parse'
    }
  },
  note: '🔗 Extracts query parameters from a URL into a clean JSON object. Duplicate keys are collected into arrays.',
})
