'use client'

import { useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '../CopyButton'
import { PresetChips } from '../calculator/PresetChips'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { uuidGeneratorL10n } from '@/lib/i18n/tools-l10n/uuid-generator'

function generateUUIDv7(): string {
  const b = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(b)
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256)
  const ts = BigInt(Date.now())
  for (let i = 0; i < 6; i++) b[i] = Number((ts >> BigInt(40 - i * 8)) & 0xffn)
  b[6] = (b[6] & 0x0f) | 0x70
  b[8] = (b[8] & 0x3f) | 0x80
  const hex = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}


const tui = makeRegistryTui({ 'uuid-generator': uuidGeneratorL10n })

/**
 * 生成器类工具(UUID、Lorem Ipsum)+ 几何 + 统计计算器
 */

// ── UUID 生成器 ──
export function UUIDGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('uuid-generator', locale, key, fb)

  const [uuids, setUuids] = useState<string[]>([])
  const [count, setCount] = useState('5')
  const [version, setVersion] = useState<'v4' | 'v7'>('v4')

  const COUNT_PRESETS = ['10', '50', '100']

  const generate = (override?: string) => {
    const n = Math.min(Math.max(1, Number(override ?? count) || 1), 100)
    const out: string[] = []
    for (let i = 0; i < n; i++) out.push(version === 'v7' ? generateUUIDv7() : generateUUID())
    setUuids(out)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={L('versionLabel', 'UUID version')}>
        {([['v4', L('verV4', 'UUID v4 (random)')], ['v7', L('verV7', 'UUID v7 (time-ordered)')]] as const).map(([v, label]) => (
          <button
            key={v}
            type="button"
            aria-pressed={version === v}
            onClick={() => setVersion(v)}
            className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${
              version === v ? 'border-brand-600 bg-brand-600 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            style={version === v ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="count" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('howMany', 'How many')}</label>
          <input id="count" type="number" min="1" max="100" value={count} onChange={(e) => setCount(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') generate() }} autoComplete="off" className="w-28 rounded-lg border border-[rgb(var(--border-strong))] bg-[rgb(var(--bg-card))] p-3 tabular-nums text-[rgb(var(--text))] shadow-sm outline-none transition focus:ring-2" />
        </div>
        <button type="button" onClick={() => generate()} className="btn btn-primary">{L('generate', '🎲 Generate UUIDs')}</button>
        <PresetChips
          presets={COUNT_PRESETS.map((v) => ({ label: v, values: { count: v } }))}
          labelOf={(fb) => fb}
          onApply={(values) => {
            setCount(values.count ?? count)
            generate(values.count)
          }}
        />
        {uuids.length > 0 && <CopyButton value={uuids.join('\n')} label={L('copyAll', 'Copy all')} />}
      </div>
      {uuids.length > 0 && (
        <div role="status" aria-live="polite" className="space-y-2">
          {uuids.map((u, i) => (
            <div key={i} className="flex items-center justify-between gap-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg-card))] p-3 shadow-sm">
              <code className="break-all font-mono text-sm text-[rgb(var(--text))]">{u}</code>
              <CopyButton value={u} label="" />
            </div>
          ))}
        </div>
      )}
      <CalculatorNote>
        {L(
          'note',
          version === 'v7'
            ? '🆔 Generates RFC 9562 UUID version 7 (48-bit Unix millisecond timestamp + version/variant bits + 74 random bits) using Web Crypto — time-sortable for database primary keys.'
            : '🆔 Generates RFC 9562 UUID version 4 (122 random bits, formerly RFC 4122) using the Web Crypto API. Switch to v7 above for timestamp-ordered UUIDs.',
        )}
      </CalculatorNote>
    </div>
  )
}

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  const b = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(b)
  } else {
    for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256)
  }
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const hex = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
