'use client'

import { useEffect, useMemo, useState } from 'react'
import { ResultCard, CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { EpochConverterL10n } from '@/lib/i18n/tools-l10n/epoch-converter'

const tui = makeRegistryTui({ 'epoch-converter': EpochConverterL10n })

/**
 * 第十批:2025-08 新增工具(自定义 client)
 * Epoch / JSON Diff / Line Diff / Robots.txt / Sleep / Cooking
 * 样式与主题全部沿用 CSS 变量口径(暗色安全),交互对齐工厂形态。
 */

// ── Unix 时间戳(Epoch)转换器 ──
export function EpochConverterClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('epoch-converter', locale, key, fb)
  // ts 为空串时不输出误导结果;now 仅在挂载后填充(SSR 首帧空,无 hydration 问题)
  const [ts, setTs] = useState('')
  const [dateInput, setDateInput] = useState('')
  const [nowSec, setNowSec] = useState<number | null>(null)
  // 挂载后填充(useMemo 里 setState 是 render 期副作用,SSR 输出 disabled
  // 而客户端立即可用,会造成 hydration 属性不匹配)
  useEffect(() => {
    setNowSec(Math.floor(Date.now() / 1000))
  }, [])

  const digits = ts.replace(/[^\d]/g, '').length
  // ≥1e12 视为毫秒;否则秒。负值(1970 前)也支持:digits 按绝对值计,
  // 负数没有「正数还没输完」的静默等待歧义,短秒值(如 -86400 → 1969-12-31)
  // 直接按秒转;正数仍保持 ≥9 位才认(输入中途不打扰)
  const parsed = /^-?\d+$/.test(ts.trim()) ? Number(ts.trim()) : NaN
  const msValid = !isNaN(parsed) && digits >= 11 && digits <= 14
  const secValid = !isNaN(parsed) && digits <= 11 && (parsed < 0 || digits >= 9)
  const date = !isNaN(parsed) ? new Date(msValid ? parsed : secValid ? parsed * 1000 : NaN) : null

  const dateToTs = useMemo(() => {
    if (!dateInput) return null
    const d = new Date(dateInput)
    return isNaN(d.getTime()) ? null : Math.floor(d.getTime() / 1000)
  }, [dateInput])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputs', 'Inputs')}</span>
        <button
          type="button"
          onClick={() => setTs(String(nowSec ?? ''))}
          className="btn btn-secondary px-3 py-1.5 text-xs"
          disabled={nowSec === null}
        >
          {L('useNow', 'Use current time')}
        </button>
      </div>

      {/* 时间戳 → 日期 */}
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <div>
          <label htmlFor="epoch-ts" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {L('tsLabel', 'Unix timestamp (seconds or milliseconds)')}
          </label>
          <input
            id="epoch-ts" type="text" inputMode="numeric" autoComplete="off"
            value={ts} onChange={(e) => setTs(e.target.value)} placeholder="1735689600"
            className="w-full rounded-lg border p-3 font-mono shadow-sm outline-none transition focus:ring-2"
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
          />
        </div>
        <div>
          <label htmlFor="epoch-date" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {L('dateLabel', 'Or pick a date (local timezone)')}
          </label>
          <input
            id="epoch-date" type="datetime-local" value={dateInput}
            onChange={(e) => setDateInput(e.target.value)}
            className="w-full rounded-lg border p-3 shadow-sm outline-none transition focus:ring-2"
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
          />
        </div>
      </div>

      <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ResultCard label={L('isoOut', 'ISO 8601 (UTC)')} highlight
          value={date && !isNaN(date.getTime()) ? date.toISOString() : '—'} />
        <ResultCard label={L('localOut', 'Your local time')}
          value={date && !isNaN(date.getTime()) ? date.toLocaleString('en-US') : '—'} />
        <ResultCard label={L('secOut', 'Seconds')}
          value={dateToTs !== null ? String(dateToTs) : date && !isNaN(date.getTime()) ? String(Math.floor(date.getTime() / 1000)) : '—'} />
        <ResultCard label={L('msOut', 'Milliseconds')}
          value={dateToTs !== null ? `${dateToTs}000` : date && !isNaN(date.getTime()) ? String(date.getTime()) : '—'} />
      </div>

      {/* 输入非空但解析不出可靠结果时给出提示,不再静默显示 '—'。
          D1 报错时机:纯数字且 ≤14 位可能是"还没输完"或短秒值(位数前缀),
          不提示、静默等待;只有混入非数字字符或位数超出毫秒上限才提示,
          避免手输 10 位时间戳在第 3~8 位时闪现警告打扰 */}
      {ts.trim() !== '' && (isNaN(parsed) || digits > 14) && (
        <p className="rounded-lg border p-3 text-sm" style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
          {L('digitHint', 'Timestamps are usually 10 digits (seconds) or 13 digits (milliseconds). This input cannot be interpreted reliably, so nothing is shown rather than a wrong guess.')}
        </p>
      )}
      <ResultActions summary={`${L('summaryTitle', 'Epoch Conversion')}\n${date && !isNaN(date.getTime()) ? `${ts} → ${date.toISOString()}` : ''}`} filename="epoch-conversion.txt"
        downloadContent={`${L('summaryTitle', 'Epoch Conversion')}\n${date && !isNaN(date.getTime()) ? `${ts} → ${date.toISOString()}` : ''}`} />
      <CalculatorNote>{L('note', '🕒 Unix time counts seconds since 1970-01-01 UTC and ignores leap seconds. JavaScript ecosystems commonly use milliseconds (13 digits).')}</CalculatorNote>
    </div>
  )
}
