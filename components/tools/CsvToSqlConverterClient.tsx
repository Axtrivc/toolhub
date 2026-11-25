'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { getCalculatorSample } from '@/lib/tool-samples'
import { CsvToSqlConverterL10n } from '@/lib/i18n/tools-l10n/csv-to-sql-converter'
import { txtVars, outVars, selVars } from './batch32Tools.shared'

// ─────────────────────────── CSV → SQL Converter ───────────────────────────

function detectDelimiter(text: string): string {
  const head = text.slice(0, 4000)
  const counts: Array<[string, number]> = [',', ';', '\t'].map((d) => {
    let n = 0
    let inQ = false
    for (const ch of head) {
      if (ch === '"') inQ = !inQ
      else if (ch === d && !inQ) n++
    }
    return [d, n]
  })
  counts.sort((a, b) => b[1] - a[1])
  return counts[0][1] > 0 ? counts[0][0] : ','
}

function parseCsv(text: string, delim: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let i = 0
  const n = text.length
  let inQuotes = false
  while (i < n) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue }
        inQuotes = false; i++; continue
      }
      field += c; i++; continue
    }
    if (c === '"' && field === '') { inQuotes = true; i++; continue }
    if (c === delim) { row.push(field); field = ''; i++; continue }
    if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field); field = ''
      rows.push(row); row = []
      i++; continue
    }
    field += c; i++
  }
  if (field !== '' || row.length > 0) { row.push(field); rows.push(row) }
  return rows.filter((r) => r.length > 1 || (r.length === 1 && r[0].trim() !== ''))
}

function sanitizeIdent(name: string): string {
  const s = name.trim().replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '')
  return /^[0-9]/.test(s) ? `_${s}` : (s || 'col')
}

/** 冷启动样例:表头 + 含逗号引号的名字 + 空单元格(NULL 演示) */
const DEFAULT_CSV = `id,name,email,signup_date,plan
1,Ada Lovelace,ada@example.com,2026-01-14,pro
2,"Liskov, Barbara",bl@example.com,2026-02-02,free
3,Alan Turing,,2026-03-30,pro`

export function CsvToSqlConverterClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tuiFromEntry(CsvToSqlConverterL10n, locale, key, fb)
  const sample = getCalculatorSample('csv-to-sql-converter')
  const [csv, setCsv] = useState(sample?.csv ?? DEFAULT_CSV)
  const [table, setTable] = useState('users')
  const [batch, setBatch] = useState(25)
  const [nullsAsNull, setNullsAsNull] = useState(true)
  const [quote, setQuote] = useState<'backtick' | 'double'>('backtick')
  const [headerRow, setHeaderRow] = useState(true)
  const [includeCols, setIncludeCols] = useState(true)
  const [inferTypes, setInferTypes] = useState(true)

  const result = useMemo(() => {
    if (!csv.trim()) return null
    if (csv.length > 200_000) return { sql: `⚠️ ${L('tooLarge', 'Input is too large — the supported size is up to 200,000 characters.')}`, stat: '' }
    const rows = parseCsv(csv, detectDelimiter(csv))
    if (rows.length === 0) return { sql: `⚠️ ${L('errNoRows', 'No rows detected — paste CSV text with a header row first.')}`, stat: '' }
    const width = Math.max(...rows.map((r) => r.length))
    const padded = rows.map((r) => (r.length === width ? r : [...r, ...Array(width - r.length).fill('')]))
    const ragged = rows.filter((r) => r.length !== width).length
    const rawColumns = headerRow
      ? padded[0].map((h, i) => sanitizeIdent(h || `col${i + 1}`))
      : Array.from({ length: width }, (_, i) => `col${i + 1}`)
    // 清洗后去重:'first name' 与 'first-name' 都成 first_name,重复列名会让 INSERT 非法
    const used = new Set<string>()
    const columns = rawColumns.map((c) => {
      let name = c
      let n = 1
      while (used.has(name)) name = `${c}_${++n}`
      used.add(name)
      return name
    })
    const data = headerRow ? padded.slice(1) : padded
    if (data.length === 0) return { sql: `⚠️ ${L('errHeaderOnly', 'Only a header row was found — add at least one data row.')}`, stat: '' }

    const numeric: boolean[] = columns.map((_, c) => inferTypes && data.every((r) => r[c].trim() === '' || /^-?\d+(\.\d+)?$/.test(r[c].trim())) && data.some((r) => r[c].trim() !== ''))
    const q = quote === 'backtick' ? '`' : '"'
    const colList = includeCols ? ` (${columns.map((c) => `${q}${c}${q}`).join(', ')})` : ''
    const valueOf = (v: string, isNum: boolean) => {
      const t = v.trim()
      if (t === '') return nullsAsNull ? 'NULL' : "''"
      // 前导零(02134、007)按数值字面量导入会静默丢零 —— 保留引号按字符串原样输出
      if (isNum && !/^-?0\d/.test(t)) return t
      return `'${t.replace(/'/g, "''")}'`
    }
    const stmts: string[] = []
    for (let s = 0; s < data.length; s += batch) {
      const chunk = data.slice(s, s + batch)
      const tuples = chunk.map((r) => `(${columns.map((_, c) => valueOf(r[c], numeric[c])).join(', ')})`)
      stmts.push(`INSERT INTO ${q}${sanitizeIdent(table)}${q}${colList} VALUES\n${tuples.join(',\n')};`)
    }
    const notes: string[] = []
    if (ragged > 0) notes.push(L('raggedNote', '{n} short row(s) were padded with empty cells').replace('{n}', String(ragged)))
    const header = `-- ${data.length} rows → ${stmts.length} INSERT statement(s), table "${sanitizeIdent(table)}"${notes.length ? `\n-- ${notes.join('; ')}` : ''}`
    return { sql: `${header}\n\n${stmts.join('\n\n')}`, stat: L('rowsStat', '{r} rows · {s} statements').replace('{r}', String(data.length)).replace('{s}', String(stmts.length)) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [csv, table, batch, nullsAsNull, quote, headerRow, includeCols, inferTypes, locale])

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="csv-in" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Your CSV')}</label>
          {sample && <button type="button" onClick={() => setCsv(sample.csv)} className="btn btn-secondary px-3 py-1.5 text-xs">{L('loadSample', 'Load Sample')}</button>}
        </div>
        <textarea id="csv-in" value={csv} onChange={(e) => setCsv(e.target.value)} rows={8} spellCheck={false}
          placeholder={'id,name,email\n1,"Liskov, Barbara",bl@example.com'}
          className="w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2"
          style={txtVars} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="csv-table" className="mb-1 block text-xs font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{L('tblLabel', 'Table name')}</label>
          <input id="csv-table" type="text" value={table} onChange={(e) => setTable(e.target.value)} spellCheck={false} className="w-full rounded-lg border p-2.5 font-mono text-sm outline-none focus:ring-2" style={txtVars} />
        </div>
        <div>
          <label htmlFor="csv-batch" className="mb-1 block text-xs font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{L('batchLabel', 'Rows per INSERT')}</label>
          <select id="csv-batch" value={batch} onChange={(e) => setBatch(Number(e.target.value))} className="w-full rounded-lg border p-2.5 text-sm" style={selVars}>
            {[1, 10, 25, 50, 100, 500].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm" style={{ color: 'rgb(var(--text-muted))' }}>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={headerRow} onChange={(e) => setHeaderRow(e.target.checked)} className="h-4 w-4 accent-brand-600" />
          {L('headerRow', 'First row is the header')}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={includeCols} onChange={(e) => setIncludeCols(e.target.checked)} className="h-4 w-4 accent-brand-600" />
          {L('includeCols', 'Column list in INSERT')}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={inferTypes} onChange={(e) => setInferTypes(e.target.checked)} className="h-4 w-4 accent-brand-600" />
          {L('inferTypes', 'Numbers unquoted')}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={nullsAsNull} onChange={(e) => setNullsAsNull(e.target.checked)} className="h-4 w-4 accent-brand-600" />
          {L('nullsAsNull', 'Empty cells → NULL')}
        </label>
        <label className="flex items-center gap-2">
          {L('quoteLabel', 'Identifiers:')}
          <select value={quote} onChange={(e) => setQuote(e.target.value as 'backtick' | 'double')} aria-label={L('quoteLabel', 'Identifier quotes')} className="rounded border px-2 py-1 text-xs" style={selVars}>
            <option value="backtick">`backtick` (MySQL)</option>
            <option value="double">"double" (ANSI)</option>
          </select>
        </label>
      </div>

      {result && (
        <div role="status" aria-live="polite" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
              {result.stat ? `${L('outputLabel', 'SQL INSERT statements')} · ${result.stat}` : L('outputLabel', 'SQL INSERT statements')}
            </span>
            <CopyButton value={result.sql} />
          </div>
          <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap" style={outVars}>{result.sql}</pre>
        </div>
      )}
      <ResultActions summary={result?.sql ?? ''} filename="import.sql" downloadContent={result?.sql ?? ''} mime="application/sql;charset=utf-8;" disabled={!result?.sql} />
      <CalculatorNote>{L('note', '🔐 Values are escaped the SQL-standard way (single quotes doubled); identifiers are sanitized to [A-Za-z0-9_] and quoted with backticks or double quotes. This is a generator for import scripts — when loading untrusted data at runtime, use parameterized queries instead of concatenation.')}</CalculatorNote>
    </div>
  )
}
