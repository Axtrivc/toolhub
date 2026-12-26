'use client'

import { useMemo, useState } from 'react'
import { CopyButton } from '@/components/CopyButton'
import { ResultActions } from '@/components/ResultActions'
import { CalculatorNote, ResultCard } from '@/components/calculator/CalculatorField'
import { SegmentedControl } from '@/components/calculator/SegmentedControl'
import { hasCJK } from '@/lib/text-stats'

/**
 * 批量文本工具 - 除 FindReplaceClient 外全部用 makeTextTool 工厂,每个仅需一个 transform 函数
 */

/** 词首大写辅助:撇号(' 与 ’ U+2019)不算词边界 —— "don't" 不会变成 "Don'T" */
export function titleCaseWords(t: string): string {
  return t.replace(
    /(^|[^\p{L}\p{N}_'\u2019])(\p{L})/gu,
    (_m, p1: string, p2: string) => p1 + p2.toUpperCase(),
  )
}

// ── CSV 转 JSON / JSON 转 CSV(纯函数导出,供单模式与合并双模式页共用同一实现)──
/** CSV → JSON 纯函数:表头为键,分隔符自动探测,支持 " ||| ;" / " ||| tab" 覆盖,RFC 4180 引号状态机 */
export function csvToJsonText(t: string): string {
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
}

/** JSON → CSV 纯函数:表头取所有对象 key 并集,嵌套对象 JSON.stringify,引号/逗号 RFC 4180 转义 */
export function jsonToCsvText(t: string): string {
  try {
    const data = JSON.parse(t)
    if (!Array.isArray(data) || data.length === 0) return '⚠️ Need a non-empty JSON array'
    const headers: string[] = []
    for (const row of data) {
      if (row && typeof row === 'object' && !Array.isArray(row)) {
        for (const k of Object.keys(row)) {
          if (!headers.includes(k)) headers.push(k)
        }
      }
    }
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
}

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

const boxStyle = {
  borderColor: 'rgb(var(--border-strong))',
  backgroundColor: 'rgb(var(--bg-card))',
  color: 'rgb(var(--text))',
}

function SwapSvg() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 16V4M7 4L3 8M7 4l4 4M17 8v12m0 0 4-4m-4 4-4-4" />
    </svg>
  )
}

// ── Binary ↔ Text(合并 binary-to-text + text-to-binary,带 Swap 互换按钮)──
export function BinaryTextDualClient() {
  const [direction, setDirection] = useState<'bin2txt' | 'txt2bin'>('bin2txt')
  const [input, setInput] = useState('01001000 01101001')

  const output = useMemo(() => {
    if (!input) return ''
    if (input.length > 200_000) return '⚠️ Input is too large — the supported size is up to 200,000 characters.'
    if (direction === 'txt2bin') {
      const bytes = new TextEncoder().encode(input)
      return [...bytes].map((b) => b.toString(2).padStart(8, '0')).join(' ')
    }
    const tokens = input.trim().split(/\s+/).filter(Boolean)
    if (tokens.some((b) => !/^[01]{1,8}$/.test(b))) {
      return '⚠️ Invalid binary (use groups of 0s and 1s, up to 8 bits each)'
    }
    try {
      return new TextDecoder('utf-8').decode(new Uint8Array(tokens.map((b) => parseInt(b, 2))))
    } catch {
      return '⚠️ Could not decode'
    }
  }, [input, direction])

  const isErr = output.startsWith('⚠️')

  const handleSwap = () => {
    if (output && !isErr) setInput(output)
    setDirection((d) => (d === 'bin2txt' ? 'txt2bin' : 'bin2txt'))
  }

  return (
    <div className="space-y-5" data-dual-converter="binary-text">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[16rem] flex-1">
          <SegmentedControl
            options={[
              { label: 'Binary → Text', value: 'bin2txt' },
              { label: 'Text → Binary', value: 'txt2bin' },
            ]}
            value={direction}
            onChange={(v) => setDirection(v as 'bin2txt' | 'txt2bin')}
            ariaLabel="Conversion direction"
            id="binary-direction"
          />
        </div>
        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap conversion direction"
          className="btn btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
        >
          <SwapSvg />
          Swap
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="merged-binary-input" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {direction === 'bin2txt' ? 'Binary (space-separated bytes)' : 'Text'}
          </label>
          <textarea
            id="merged-binary-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={6}
            spellCheck={false}
            className="w-full rounded-lg border p-4 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
            style={boxStyle}
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="merged-binary-output" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
              {direction === 'bin2txt' ? 'Decoded text' : 'Binary'}
            </label>
            <CopyButton value={isErr ? '' : output} disabled={isErr || !output} />
          </div>
          <textarea
            id="merged-binary-output"
            readOnly
            value={output}
            rows={6}
            spellCheck={false}
            className="w-full rounded-lg border-2 p-4 font-mono text-sm outline-none"
            style={boxStyle}
          />
        </div>
      </div>

      {isErr && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{output}</p>}
      <ResultActions
        summary={isErr ? '' : output}
        filename={direction === 'bin2txt' ? 'decoded-text.txt' : 'text-binary.txt'}
        downloadContent={isErr ? '' : output}
        disabled={isErr || !output}
      />
      <CalculatorNote>
        Each group of up to 8 bits is one UTF-8 byte — Chinese characters and emoji encode to multiple bytes and decode back losslessly. Use Swap to flip direction and feed the result straight back in.
      </CalculatorNote>
    </div>
  )
}

// ── CSV ↔ JSON(合并 csv-to-json + json-to-csv,带 Swap 互换按钮)──
export function CsvJsonDualClient() {
  const [direction, setDirection] = useState<'csv2json' | 'json2csv'>('csv2json')
  const [input, setInput] = useState('name,age,city\nJohn,30,NYC\nJane,25,LA')

  const output = useMemo(() => {
    if (!input.trim()) return ''
    if (input.length > 200_000) return '⚠️ Input is too large — the supported size is up to 200,000 characters.'
    return direction === 'csv2json' ? csvToJsonText(input) : jsonToCsvText(input)
  }, [input, direction])

  const isErr = output.startsWith('⚠️')

  const handleSwap = () => {
    if (output && !isErr) setInput(output)
    setDirection((d) => (d === 'csv2json' ? 'json2csv' : 'csv2json'))
  }

  return (
    <div className="space-y-5" data-dual-converter="csv-json">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[16rem] flex-1">
          <SegmentedControl
            options={[
              { label: 'CSV to JSON', value: 'csv2json' },
              { label: 'JSON to CSV', value: 'json2csv' },
            ]}
            value={direction}
            onChange={(v) => setDirection(v as 'csv2json' | 'json2csv')}
            ariaLabel="CSV JSON conversion direction"
            id="csv-json-direction"
          />
        </div>
        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap conversion direction"
          className="btn btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
        >
          <SwapSvg />
          Swap
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="merged-csv-input" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {direction === 'csv2json' ? 'CSV (with header row)' : 'JSON array of objects'}
          </label>
          <textarea
            id="merged-csv-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={8}
            spellCheck={false}
            className="w-full rounded-lg border p-4 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
            style={boxStyle}
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="merged-csv-output" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
              {direction === 'csv2json' ? 'JSON array' : 'CSV'}
            </label>
            <CopyButton value={isErr ? '' : output} disabled={isErr || !output} />
          </div>
          <textarea
            id="merged-csv-output"
            readOnly
            value={output}
            rows={8}
            spellCheck={false}
            className="w-full rounded-lg border-2 p-4 font-mono text-sm outline-none"
            style={boxStyle}
          />
        </div>
      </div>

      {isErr && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{output}</p>}
      <ResultActions
        summary={isErr ? '' : output}
        filename={direction === 'csv2json' ? 'converted.json' : 'converted.csv'}
        downloadContent={isErr ? '' : output}
        mime={direction === 'csv2json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8'}
        disabled={isErr || !output}
      />
      <CalculatorNote>
        CSV → JSON uses the header row as keys and auto-detects comma, semicolon, or tab delimiters (append " ||| ;" or " ||| tab" to override). JSON → CSV keeps the union of all object keys as headers and escapes commas and quotes. Swap flips direction and swaps the output into the input box.
      </CalculatorNote>
    </div>
  )
}

// ── JSON Format / Minify 双模式 + 压缩率(合并 json-minifier 到 json-formatter)──
const JSON_SAMPLE_FORMATTED = '{\n  "name": "John",\n  "age": 30,\n  "city": "NYC",\n  "skills": ["js", "css"]\n}'

export function JsonFormatMinifyClient() {
  const [mode, setMode] = useState<'format' | 'minify'>('format')
  const [indent, setIndent] = useState('2')
  const [input, setInput] = useState(JSON_SAMPLE_FORMATTED)

  const output = useMemo(() => {
    if (!input.trim()) return ''
    if (input.length > 200_000) return '⚠️ Input is too large — the supported size is up to 200,000 characters.'
    try {
      const parsed: unknown = JSON.parse(input)
      const space = mode === 'minify' ? undefined : indent === 'tab' ? '\t' : Number(indent)
      return JSON.stringify(parsed, null, space)
    } catch (e) {
      return `⚠️ Invalid JSON: ${(e as Error).message}`
    }
  }, [input, mode, indent])

  const isErr = output.startsWith('⚠️')
  const stats = useMemo(() => {
    const enc = new TextEncoder()
    const inB = input ? enc.encode(input).length : 0
    const outB = !isErr && output ? enc.encode(output).length : 0
    const savedPct = inB > 0 && !isErr && output ? ((inB - outB) / inB) * 100 : 0
    return { inB, outB, savedPct }
  }, [input, output, isErr])

  return (
    <div className="space-y-5" data-dual-tool="json-format-minify">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full max-w-xs">
          <SegmentedControl
            options={[{ label: 'Format', value: 'format' }, { label: 'Minify', value: 'minify' }]}
            value={mode}
            onChange={(v) => setMode(v as 'format' | 'minify')}
            ariaLabel="JSON mode (Format or Minify)"
            id="json-fm-mode"
          />
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setInput(JSON_SAMPLE_FORMATTED)} className="btn btn-secondary px-3 py-1.5 text-xs">Load Sample</button>
          <button type="button" onClick={() => setInput('')} className="btn btn-secondary px-3 py-1.5 text-xs" disabled={!input}>Clear</button>
        </div>
      </div>

      {mode === 'format' && (
        <div className="max-w-xs">
          <label htmlFor="json-fm-indent" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Indentation</label>
          <select
            id="json-fm-indent"
            value={indent}
            onChange={(e) => setIndent(e.target.value)}
            className="w-full rounded-lg border p-2.5 text-sm"
            style={boxStyle}
          >
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tab</option>
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="json-fm-input" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Input JSON</label>
          <textarea
            id="json-fm-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={10}
            spellCheck={false}
            className="w-full rounded-lg border p-4 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
            style={boxStyle}
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="json-fm-output" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
              {mode === 'minify' ? 'Minified JSON' : 'Formatted JSON'}
            </label>
            <CopyButton value={isErr ? '' : output} disabled={isErr || !output} />
          </div>
          <textarea
            id="json-fm-output"
            readOnly
            value={output}
            rows={10}
            spellCheck={false}
            className="w-full rounded-lg border-2 p-4 font-mono text-sm outline-none"
            style={boxStyle}
          />
        </div>
      </div>

      {isErr ? (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">{output}</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ResultCard label="Bytes in (UTF-8)" value={stats.inB.toLocaleString('en-US')} />
          <ResultCard label="Bytes out (UTF-8)" value={stats.outB.toLocaleString('en-US')} />
          <ResultCard
            label="Compression saved"
            value={`${stats.savedPct.toFixed(1)}%`}
            highlight
            sublabel={stats.savedPct >= 0 ? 'Positive = smaller than input' : 'Negative = expanded by formatting'}
          />
        </div>
      )}

      <ResultActions
        summary={isErr ? '' : output}
        filename={mode === 'minify' ? 'minified.json' : 'formatted.json'}
        downloadContent={isErr ? '' : output}
        mime="application/json;charset=utf-8"
        disabled={isErr || !output}
      />
      <CalculatorNote>
        Format pretty-prints and validates JSON with your chosen indentation; Minify removes insignificant whitespace to the smallest valid payload. Compression saved compares exact UTF-8 byte sizes of input and output.
      </CalculatorNote>
    </div>
  )
}

// ── Case Converter(合并 uppercase / lowercase / title / sentence / slug-to-title)──
type CaseMode = 'upper' | 'lower' | 'title' | 'sentence' | 'slug-title'

const CASE_SAMPLES: Record<CaseMode, string> = {
  upper: 'Hello World',
  lower: 'Hello World',
  title: 'the quick brown fox',
  sentence: 'hello. my name is john. how are you?',
  'slug-title': 'how-to-make-pancakes',
}

const CASE_NOTES: Record<CaseMode, string> = {
  upper: '🔤 Converts every letter to uppercase. Useful for titles, headings, and emphasis.',
  lower: '🔡 Converts every letter to lowercase. Useful for emails, URLs, and code.',
  title: '📝 Capitalizes the first letter of each word using Unicode-aware boundaries (don\'t stays Don\'t). Ideal for titles and headings.',
  sentence: '✍️ Capitalizes the first letter of each sentence (recognizes . ! ? and 。 ！ ？). Fix proper nouns manually for best results.',
  'slug-title': '🔤 Reverses URL slugs back to readable titles: replaces hyphens and underscores with spaces and capitalizes words.',
}

const CJK_NOTE = 'ℹ️ Case conversion only affects Latin letters — Chinese characters are unchanged.'

function convertCase(t: string, mode: CaseMode): string {
  if (!t) return ''
  if (mode === 'upper') return t.toUpperCase()
  if (mode === 'lower') return t.toLowerCase()
  if (mode === 'title') {
    const out = titleCaseWords(t.toLowerCase())
    if (out === t && hasCJK(t)) return t + '\n\n' + CJK_NOTE
    return out
  }
  if (mode === 'sentence') {
    const out = t.toLowerCase().replace(/(^\s*\p{L}|[.!?。！？]\s*\p{L})/gu, (c) => c.toUpperCase())
    if (out === t && hasCJK(t)) return t + '\n\n' + CJK_NOTE
    return out
  }
  return titleCaseWords(t.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim())
}

export function CaseConverterClient() {
  const [mode, setMode] = useState<CaseMode>('upper')
  const [input, setInput] = useState(CASE_SAMPLES.upper)

  const output = useMemo(() => convertCase(input, mode), [input, mode])
  const isInfo = output.includes('ℹ️')
  const copyValue = isInfo ? input : output

  const selectMode = (next: CaseMode) => {
    if (next !== mode) {
      setInput((prev) => (prev === CASE_SAMPLES[mode] || prev === '' ? CASE_SAMPLES[next] : prev))
      setMode(next)
    }
  }

  const modeOptions: Array<{ value: CaseMode; label: string }> = [
    { value: 'upper', label: 'UPPERCASE' },
    { value: 'lower', label: 'lowercase' },
    { value: 'title', label: 'Title Case' },
    { value: 'sentence', label: 'Sentence case' },
    { value: 'slug-title', label: 'Slug to Title' },
  ]

  return (
    <div className="space-y-5" data-case-converter={mode}>
      <div role="group" aria-label="Case conversion mode" className="flex flex-wrap gap-2">
        {modeOptions.map((m) => (
          <button
            key={m.value}
            type="button"
            onClick={() => selectMode(m.value)}
            aria-pressed={mode === m.value}
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
              mode === m.value
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800'
            }`}
            style={mode === m.value ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="case-input" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Your text</label>
            <button type="button" onClick={() => setInput('')} className="text-xs text-slate-500 hover:text-red-500 dark:text-slate-400" disabled={!input}>Clear</button>
          </div>
          <textarea
            id="case-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={7}
            spellCheck={false}
            placeholder="Type or paste text here..."
            className="w-full rounded-lg border p-4 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
            style={boxStyle}
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="case-output" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Converted text</label>
            <CopyButton value={copyValue} disabled={!copyValue} />
          </div>
          <textarea
            id="case-output"
            readOnly
            value={output}
            rows={7}
            spellCheck={false}
            placeholder="Result will appear here..."
            className="w-full rounded-lg border-2 p-4 font-mono text-sm outline-none"
            style={boxStyle}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'rgb(var(--text-faint))' }}>
        <span>{input.length.toLocaleString('en-US')} characters</span>
        <span>{input.trim() ? input.trim().split(/\s+/).length : 0} words</span>
      </div>
      <ResultActions
        summary={copyValue}
        filename="case-converted.txt"
        downloadContent={copyValue}
        disabled={!copyValue}
      />
      <CalculatorNote>{CASE_NOTES[mode]}</CalculatorNote>
    </div>
  )
}
