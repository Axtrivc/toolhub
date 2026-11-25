'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { selVars } from './batch16AITools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { OpenaiToolsBuilderL10n } from '@/lib/i18n/tools-l10n/openai-tools-builder'

const tui = makeRegistryTui({ 'openai-tools-builder': OpenaiToolsBuilderL10n })

// ══════════════ OpenAI Tools JSON Builder ══════════════
/** id 用于 <input> 行的稳定 key:参数行可中途删除,用索引当 key 会让受控输入
 *  在删除中间行时错位(焦点/输入法组合态串行)。模块级自增即可,无需进入 state。 */
let toolParamUid = 0

interface ToolParam { id: number; name: string; type: string; description: string; required: boolean; enumValues: string }

const TS_TYPES = ['string', 'number', 'boolean', 'object', 'array', 'integer']

export function ToolsBuilderClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('openai-tools-builder', locale, key, fb)
  const [fnName, setFnName] = useState('get_weather')
  const [fnDesc, setFnDesc] = useState('Get current weather for a city')
  const [params, setParams] = useState<ToolParam[]>([
    { id: toolParamUid++, name: 'city', type: 'string', description: 'City name, e.g. "San Francisco"', required: true, enumValues: '' },
    { id: toolParamUid++, name: 'unit', type: 'string', description: 'Temperature unit', required: false, enumValues: 'celsius, fahrenheit' },
  ])

  const toolsJson = useMemo(() => {
    const properties: Record<string, unknown> = {}
    const required: string[] = []
    for (const p of params) {
      if (!p.name.trim()) continue
      const prop: Record<string, unknown> = { type: p.type }
      if (p.description.trim()) prop.description = p.description
      if (p.enumValues.trim()) {
        prop.enum = p.enumValues.split(',').map((v) => v.trim()).filter(Boolean)
      }
      properties[p.name] = prop
      if (p.required) required.push(p.name)
    }
    const tool = {
      type: 'function',
      function: {
        name: fnName.trim() || 'my_function',
        description: fnDesc.trim(),
        parameters: { type: 'object', properties, ...(required.length ? { required } : {}) },
      },
    }
    return JSON.stringify([tool], null, 2)
  }, [fnName, fnDesc, params])

  const inpCls = 'w-full rounded-lg border p-2.5 text-xs shadow-sm outline-none transition focus:ring-2'

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <div>
          <label htmlFor="tb-name" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('fnName', 'Function name')}</label>
          <input id="tb-name" value={fnName} onChange={(e) => setFnName(e.target.value)} placeholder="get_weather" spellCheck={false} className={inpCls} style={selVars} />
        </div>
        <div>
          <label htmlFor="tb-desc" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('fnDesc', 'Description (what the model sees)')}</label>
          <input id="tb-desc" value={fnDesc} onChange={(e) => setFnDesc(e.target.value)} placeholder="Get current weather…" className={inpCls} style={selVars} />
        </div>
      </div>

      <div className="space-y-3">
        <span className="block text-sm font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{L('paramsLabel', 'Parameters')}</span>
        {params.map((p, i) => (
          <div key={p.id} className="grid grid-cols-1 gap-2 rounded-lg border p-3 md:grid-cols-[1fr_6rem_1fr_1fr_auto_auto]" style={{ borderColor: 'rgb(var(--border))' }}>
            <input aria-label={L('pName', 'Param name')} value={p.name} placeholder="city" spellCheck={false}
              onChange={(e) => setParams(params.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} className={inpCls} style={selVars} />
            <select aria-label={L('pType', 'Type')} value={p.type}
              onChange={(e) => setParams(params.map((x, j) => (j === i ? { ...x, type: e.target.value } : x)))} className={inpCls} style={selVars}>
              {TS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input aria-label={L('pDesc', 'Param description')} value={p.description} placeholder="City name"
              onChange={(e) => setParams(params.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} className={inpCls} style={selVars} />
            <input aria-label={L('pEnum', 'Enum values (comma-separated, optional)')} value={p.enumValues} placeholder="celsius, fahrenheit" spellCheck={false}
              onChange={(e) => setParams(params.map((x, j) => (j === i ? { ...x, enumValues: e.target.value } : x)))} className={inpCls} style={selVars} />
            <label className="flex items-center gap-1.5 text-xs" style={{ color: 'rgb(var(--text-muted))' }}>
              <input type="checkbox" checked={p.required}
                onChange={(e) => setParams(params.map((x, j) => (j === i ? { ...x, required: e.target.checked } : x)))}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 dark:border-slate-600" />
              {L('required', 'req')}
            </label>
            <button type="button" onClick={() => setParams(params.filter((_, j) => j !== i))} disabled={params.length <= 1}
              aria-label={L('removeParam', 'Remove parameter')}
              className="rounded-lg px-2 text-sm text-muted-ink hover:text-red-500 dark:text-muted-ink">✕</button>
          </div>
        ))}
        <button type="button" onClick={() => setParams([...params, { id: toolParamUid++, name: '', type: 'string', description: '', required: false, enumValues: '' }])}
          className="text-sm font-medium text-brand-600 hover:underline dark:text-blue-400">+ {L('addParam', 'Add parameter')}</button>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('jsonLabel', 'tools JSON')}</span>
          <CopyButton value={toolsJson} />
        </div>
        <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-xs whitespace-pre" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{toolsJson}</pre>
      </div>
      <ResultActions summary={toolsJson} filename="tools.json" downloadContent={toolsJson} mime="application/json;charset=utf-8;" copyLabel={L('copyJson', 'Copy JSON')} />
      <CalculatorNote>{L('note', '🛠️ Output matches the OpenAI tools array (also accepted by Anthropic tool-use with minor key renames). "integer" maps to JSON Schema integer; enums become string unions the model must respect. Description quality drives calling accuracy more than anything else here.')}</CalculatorNote>
    </div>
  )
}
