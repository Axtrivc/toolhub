'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { csvToJsonL10n } from '@/lib/i18n/tools-l10n/csv-to-json'

/** RFC 4180 CSV 解析(字符级状态机):支持 "..." 引号字段(内含分隔符/换行)与 "" 转义引号。
    引号内字段原样保留(不 trim),仅未加引号的字段 trim */
function parseCsv(text: string, delim: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cur = ''
  let inQ = false
  let quoted = false
  const endField = () => {
    row.push(quoted ? cur : cur.trim())
    cur = ''
    quoted = false
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"'
          i++
        } else {
          inQ = false
        }
      } else {
        cur += c
      }
    } else if (c === '"') {
      inQ = true
      quoted = true
    } else if (c === delim) {
      endField()
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      endField()
      rows.push(row)
      row = []
    } else {
      cur += c
    }
  }
  // 末尾无换行符时收尾;以换行结尾则不再追加空行
  if (cur !== '' || row.length > 0 || quoted) {
    endField()
    rows.push(row)
  }
  return rows
}

/** 首行自动探测分隔符:统计 tab / 逗号 / 分号出现次数(移植自 CsvToMarkdownTableClient) */
function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? ''
  const counts: [string, number][] = [
    ['\t', (firstLine.match(/\t/g) ?? []).length],
    [',', (firstLine.match(/,/g) ?? []).length],
    [';', (firstLine.match(/;/g) ?? []).length],
  ]
  counts.sort((a, b) => b[1] - a[1])
  return counts[0][1] > 0 ? counts[0][0] : ','
}

// ── CSV 转 JSON ──
export const CSVtoJSONClient = makeTextTool({
  slug: 'csv-to-json',
  l10n: csvToJsonL10n,
  inputLabel: 'CSV (with header row)',
  outputLabel: 'JSON array',
  defaultInput: 'name,age,city\nJohn,30,NYC\nJane,25,LA',
  // 字符级状态机 + 逐字段拼接,大输入下明显变慢:>200k 走门控提示
  maxInputChars: 200_000,
  transform: (t) => {
    // 可选分隔符覆盖:CSV 末尾追加 " ||| ,"/" ||| ;"/" ||| \t"(或字面 "tab"/真实制表符);
    // 尾段不是合法分隔符指令时整段按 CSV 处理,正文含 ||| 不受影响
    let csv = t
    let delim = detectDelimiter(t)
    const sep = t.lastIndexOf('|||')
    if (sep !== -1) {
      const spec = t.slice(sep + 3).trim().toLowerCase()
      const override =
        spec === ',' ? ',' : spec === ';' ? ';' : spec === '\\t' || spec === 'tab' || spec === '\t' ? '\t' : null
      if (override) {
        csv = t.slice(0, sep)
        delim = override
      }
    }
    const rows = parseCsv(csv, delim).filter((r) => r.some((c) => c !== ''))
    if (rows.length < 2) return '[]'
    const headers = rows[0]
    const data = rows.slice(1).map((cells) => {
      const obj: Record<string, string> = {}
      headers.forEach((h, i) => { obj[h] = cells[i] ?? '' })
      return obj
    })
    return JSON.stringify(data, null, 2)
  },
  note: '🔄 Converts CSV to JSON objects using the header row as keys. The delimiter (comma, semicolon, tab) is auto-detected — append " ||| ;" or " ||| \\t" to override. Quoted fields keep their spacing.',
})
