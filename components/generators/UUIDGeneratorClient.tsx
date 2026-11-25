'use client'

import { useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '../CopyButton'
import { PresetChips } from '../calculator/PresetChips'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { uuidGeneratorL10n } from '@/lib/i18n/tools-l10n/uuid-generator'

const tui = makeRegistryTui({ 'uuid-generator': uuidGeneratorL10n })

/**
 * 生成器类工具(UUID、Lorem Ipsum)+ 几何 + 统计计算器
 */

// ── UUID 生成器 ──
export function UUIDGeneratorClient() {
  const { locale } = useApp()
  // 取本地化 UI 串;缺失回退英文(SSR 恒英文)。
  const L = (key: string, fb: string) => tui('uuid-generator', locale, key, fb)

  const [uuids, setUuids] = useState<string[]>([])
  const [count, setCount] = useState('5')

  // 常用量批量档(10/50/100):生成随机串零成本、旧结果可整体丢弃,
  // 所以点 chip 即按该数量直接重生成——省去"选中数字→重输→点生成"三步。
  const COUNT_PRESETS = ['10', '50', '100']

  // override 用于预设 chip 单击直出(此时 state 尚未更新,不能读 count);
  // onClick 处必须 () => generate(),避免把 MouseEvent 当 override 传入
  const generate = (override?: string) => {
    const n = Math.min(Math.max(1, Number(override ?? count) || 1), 100)
    const out: string[] = []
    for (let i = 0; i < n; i++) out.push(generateUUID())
    setUuids(out)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="count" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('howMany', 'How many')}</label>
          <input id="count" type="number" min="1" max="100" value={count} onChange={(e) => setCount(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') generate() }} autoComplete="off" className="w-28 rounded-lg border border-[rgb(var(--border-strong))] bg-[rgb(var(--bg-card))] p-3 tabular-nums text-[rgb(var(--text))] shadow-sm outline-none transition focus:ring-2" />
        </div>
        <button onClick={() => generate()} className="btn btn-primary">{L('generate', '🎲 Generate UUIDs')}</button>
        {/* 纯数字标签无需本地化 */}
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
          '🆔 Generates RFC 4122 v4 UUIDs using the Web Crypto API. Used for unique IDs in databases, sessions, and distributed systems.',
        )}
      </CalculatorNote>
    </div>
  )
}

function generateUUID(): string {
  // 优先原生 randomUUID;不可用时用 getRandomValues 实现 RFC 4122 v4
  // (16 字节,第 7 字节高 4 位置 0100、第 9 字节高 2 位置 10)——逻辑同
  // SecretKeyGeneratorClient 的 uuidV4,不跨文件 import 私有函数
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  const b = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(b)
  } else {
    // 极端兜底:非安全上下文等无 crypto 的环境(仅影响随机性来源)
    for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256)
  }
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const hex = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
