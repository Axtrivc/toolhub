'use client'

import { useEffect, useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { selVars } from './batch15Tools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { JsonToZodL10n } from '@/lib/i18n/tools-l10n/json-to-zod'

const tui = makeRegistryTui({ 'json-to-zod': JsonToZodL10n })

// ── JSON → Zod ──
type Json = unknown

function zodType(value: Json, indent: number, keyRaw: string): string {
  const pad = '  '.repeat(indent)
  const k = JSON.stringify(keyRaw)
  if (value === null) return `${pad}${k}: z.null(),`
  if (typeof value === 'boolean') return `${pad}${k}: z.boolean(),`
  if (typeof value === 'number') {
    return Number.isInteger(value)
      ? `${pad}${k}: z.number().int(),`
      : `${pad}${k}: z.number(),`
  }
  if (typeof value === 'string') return `${pad}${k}: z.string(),`
  if (Array.isArray(value)) {
    if (value.length === 0) return `${pad}${k}: z.array(z.unknown()),`
    // 数组元素取首个样本的形状;混合类型给 union
    const uniqueShapes = new Set(value.map((v) => JSON.stringify(typeSig(v))))
    if (uniqueShapes.size > 1) {
      const variants = [...value].slice(0, 3).map((v) => zodInline(v, 0))
      return `${pad}${k}: z.array(z.union([${variants.join(', ')}])),`
    }
    return `${pad}${k}: z.array(${zodInline(value[0], 0)}),`
  }
  // object
  const entries = Object.entries(value as Record<string, Json>)
    .map(([ik, iv]) => zodType(iv, indent + 1, ik))
    .join('\n')
  return `${pad}${k}: z.object({\n${entries}\n${pad}}),`
}

function typeSig(v: Json): Json {
  if (v === null) return 'null'
  if (Array.isArray(v)) return v.length ? ['arr', typeSig(v[0])] : ['arr', 'empty']
  if (typeof v === 'object') return ['obj']
  // 整数/浮点分开标记:混合数值数组(如 [19, 19.99])才能触发 union,
  // 否则会错生成 z.array(z.number().int()) 而拒收样本自身的浮点元素
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float'
  return typeof v
}

function zodInline(v: Json, indent: number): string {
  if (v === null) return 'z.null()'
  if (typeof v === 'boolean') return 'z.boolean()'
  if (typeof v === 'number') return Number.isInteger(v) ? 'z.number().int()' : 'z.number()'
  if (typeof v === 'string') return 'z.string()'
  if (Array.isArray(v)) {
    if (!v.length) return 'z.array(z.unknown())'
    return `z.array(${zodInline(v[0], indent)})`
  }
  const entries = Object.entries(v as Record<string, Json>).map(([ik, iv]) => zodType(iv, 1, ik)).join('\n')
  return `z.object({\n${entries}\n  })`
}

export function JsonToZodClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('json-to-zod', locale, key, fb)
  const sample = getCalculatorSample('json-to-zod')
  const [json, setJson] = useState(sample?.json ?? '')

  // P-1 大 JSON 粘贴防线:每击键全量 JSON.parse + schema 字符串拼装,
  // 超大输入会逐键卡顿。200ms 防抖(regex-tester 同款)+ 100k 字符截断
  // (code-beautifier 同款上限);原始文本保留在输入框,可删字恢复。
  const MAX_JSON_CHARS = 100_000
  const [debouncedJson, setDebouncedJson] = useState(json)
  useEffect(() => {
    const id = setTimeout(() => setDebouncedJson(json), 200)
    return () => clearTimeout(id)
  }, [json])
  const safeJson = debouncedJson.length > MAX_JSON_CHARS ? debouncedJson.slice(0, MAX_JSON_CHARS) : debouncedJson

  const { code, error } = useMemo(() => {
    if (!safeJson.trim()) return { code: '', error: '' }
    try {
      const parsed = JSON.parse(safeJson) as Record<string, Json>
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return { code: '', error: L('rootObj', 'Root must be a JSON object ({ … })') }
      }
      const entries = Object.entries(parsed).map(([k, v]) => zodType(v, 1, k)).join('\n')
      return { code: `import { z } from 'zod'\n\nexport const Schema = z.object({\n${entries}\n})\n\nexport type Schema = z.infer<typeof Schema>`, error: '' }
    } catch (e) {
      return { code: '', error: (e as Error).message }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeJson, locale])

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="jz-in" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Your JSON')}</label>
            {sample && <button type="button" onClick={() => setJson(sample.json ?? '')} className="btn btn-secondary px-3 py-1.5 text-xs">{L('loadSample', 'Load Sample')}</button>}
          </div>
          <textarea id="jz-in" value={json} onChange={(e) => setJson(e.target.value)} rows={12} spellCheck={false}
            placeholder={'{\n  "name": "Ada",\n  "age": 36,\n  "tags": ["math", "pioneer"],\n  "profile": { "verified": true }\n}'}
            className="w-full rounded-lg border p-4 font-mono text-xs outline-none transition focus:ring-2" style={selVars} />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Zod schema</span>
            {code && <CopyButton value={code} />}
          </div>
          <pre data-code-output className="h-[19rem] overflow-auto rounded-lg border p-4 font-mono text-xs whitespace-pre" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{code || '—'}</pre>
        </div>
      </div>

      {json.length > MAX_JSON_CHARS && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
          ⚠️ {L('tooLong', 'JSON exceeds the {n}-character limit — the schema is generated from the beginning only.').replace('{n}', MAX_JSON_CHARS.toLocaleString('en-US'))}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-3 font-mono text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">⚠️ {error}</p>
      )}
      {code && <ResultActions summary={code} filename="schema.ts" downloadContent={code} mime="text/plain;charset=utf-8;" copyLabel={L('copySchema', 'Copy Schema')} />}
      <CalculatorNote>{L('note', '🧬 Integers become z.number().int(); mixed arrays emit z.union with up to 3 sample shapes; empty arrays fall back to z.unknown. Keys observed as null emit z.null() — widen those by hand if real values can appear, and add .optional() where APIs omit fields.')}</CalculatorNote>
    </div>
  )
}
