'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { selVars } from './batch16AITools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { PromptTemplateFillerL10n } from '@/lib/i18n/tools-l10n/prompt-template-filler'

const tui = makeRegistryTui({ 'prompt-template-filler': PromptTemplateFillerL10n })

// ══════════════ Prompt Template Filler ══════════════
export function PromptTemplateFillerClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('prompt-template-filler', locale, key, fb)
  const sample = getCalculatorSample('prompt-template-filler')
  const [template, setTemplate] = useState(sample?.template ?? '')
  const [varsJson, setVarsJson] = useState(sample?.vars ?? '{}')

  const state = useMemo(() => {
    const vars: Record<string, string> = {}
    let varError = ''
    try {
      const parsed = JSON.parse(varsJson) as Record<string, unknown>
      for (const [k, v] of Object.entries(parsed)) {
        vars[k] = typeof v === 'string' ? v : JSON.stringify(v)
      }
    } catch (e) {
      varError = (e as Error).message
    }
    // 收集模板变量 {{var}} 与 {var}(避开 {{{ }});缺失集合
    const used = new Set<string>()
    for (const m of template.matchAll(/\{\{\s*([\w.-]+)\s*\}\}/g)) used.add(m[1])
    for (const m of template.matchAll(/(?<!\{)\{\s*([\w.-]+)\s*\}(?!\})/g)) used.add(m[1])
    const missing = [...used].filter((k) => !(k in vars))
    // 渲染:双花括号优先(必须完全匹配才替换),单花括号其次
    let out = template
      .replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (full, k: string) => (k in vars ? vars[k] : full))
    out = out.replace(/(?<!\{)\{\s*([\w.-]+)\s*\}(?!\})/g, (full, k: string) => (k in vars ? vars[k] : full))
    return { out, missing, varError }
  }, [template, varsJson])

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="pt-tpl" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('templateLabel', 'Template with {{variables}}')}</label>
          <textarea id="pt-tpl" value={template} onChange={(e) => setTemplate(e.target.value)} rows={9} spellCheck={false}
            placeholder={'You are a {role}. Explain {{topic}} to {{audience}} in {words} words.'}
            className="w-full rounded-lg border p-4 font-mono text-xs outline-none transition focus:ring-2" style={selVars} />
        </div>
        <div>
          <label htmlFor="pt-vars" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('varsLabel', 'Variables (JSON object)')}</label>
          <textarea id="pt-vars" value={varsJson} onChange={(e) => setVarsJson(e.target.value)} rows={9} spellCheck={false}
            placeholder={'{\n  "role": "senior dev",\n  "topic": "closures",\n  "audience": "beginners",\n  "words": 100\n}'}
            className="w-full rounded-lg border p-4 font-mono text-xs outline-none transition focus:ring-2" style={selVars} />
        </div>
      </div>

      {state.varError && (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">⚠️ {L('badJson', 'Variables JSON:')} {state.varError}</p>
      )}
      {!state.varError && state.missing.length > 0 && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
          ⚠️ {L('missingVars', 'Unfilled variables:')} <code className="font-mono">{state.missing.map((m) => `{{${m}}}`).join(', ')}</code>
        </p>
      )}

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('filledLabel', 'Filled prompt')}</span>
          <CopyButton value={state.out} />
        </div>
        <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{state.out || '—'}</pre>
      </div>
      <ResultActions summary={state.out} filename="filled-prompt.txt" downloadContent={state.out} mime="text/plain;charset=utf-8;" copyLabel={L('copyPrompt', 'Copy Prompt')} />
      <CalculatorNote>{L('note', '🧩 Supports both {{double}} (mustache-style) and {single} (f-string-style) placeholders — double braces replace first, so mixed templates behave predictably. Non-string JSON values are stringified. Everything stays in your browser.')}</CalculatorNote>
    </div>
  )
}
