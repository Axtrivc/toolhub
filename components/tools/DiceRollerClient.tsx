'use client'

import { useCallback, useRef, useState } from 'react'
import { CalculatorField, CalculatorNote } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { randInt } from './batch14FunTools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { DiceRollerL10n } from '@/lib/i18n/tools-l10n/dice-roller'

const tui = makeRegistryTui({ 'dice-roller': DiceRollerL10n })

// ── 骰子 ──
const DIE_TYPES = [4, 6, 8, 10, 12, 20, 100] as const

export function DiceRollerClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('dice-roller', locale, key, fb)
  const [sides, setSides] = useState<number>(6)
  const [count, setCount] = useState('2')
  const [rolls, setRolls] = useState<number[]>([])
  // 历史条目带自增 id:列表新纪录总是插到最前(index key 会随插入整体移位,
  // 稳定 key 让 React 不必逐行复用错位节点);上限 6 条由 slice 截断
  const [history, setHistory] = useState<{ id: number; text: string }[]>([])
  const histSeq = useRef(0)

  // 骰子数量钳制在 1..20(防卡死);按钮文案与实际投掷数共用同一钳制值,
  // 否则输入 25 时按钮显示 "Roll 25×" 而实际只掷 20 颗
  const nDice = Math.min(Math.max(Math.round(Number(count) || 1), 1), 20)
  const roll = useCallback(() => {
    const out = Array.from({ length: nDice }, () => randInt(sides) + 1)
    setRolls(out)
    setHistory((h) => [{ id: ++histSeq.current, text: `${nDice}d${sides}: ${out.join(' + ')} = ${out.reduce((a, b) => a + b, 0)}` }, ...h].slice(0, 6))
  }, [sides, nDice])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {DIE_TYPES.map((d) => (
          <button key={d} type="button" onClick={() => setSides(d)} aria-pressed={sides === d}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              sides === d ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300' : ''
            }`}
            style={sides === d ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
            d{d}
          </button>
        ))}
        <div className="w-24">
          <CalculatorField id="dr-count" label={L('countLabel', '# dice')} value={count} onChange={setCount} placeholder="2" />
        </div>
      </div>

      <button type="button" onClick={roll}
        className="btn btn-primary w-full rounded-xl py-4 text-lg font-bold">
        🎲 {L('rollBtn', 'Roll {n}× d{s}').replace('{n}', String(nDice)).replace('{s}', String(sides))}
      </button>

      {rolls.length > 0 && (
        <div role="status" aria-live="polite" className="flex flex-wrap items-center justify-center gap-3">
          {rolls.map((r, i) => (
            <span key={`${i}-${r}`} className="flex h-16 w-16 items-center justify-center rounded-xl border-2 text-2xl font-bold shadow-sm"
              style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}>
              {r}
            </span>
          ))}
          <span className="ml-2 font-serif text-xl font-normal tabular-nums" style={{ color: 'rgb(var(--text-muted))' }}>
            = {rolls.reduce((a, b) => a + b, 0)}
          </span>
        </div>
      )}

      {history.length > 0 && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide" style={{ color: 'rgb(var(--text-subtle))' }}>{L('history', 'Recent rolls')}</span>
            <button type="button" onClick={() => setHistory([])} className="-my-1 rounded-md px-2 py-1.5 text-xs text-muted-ink hover:text-red-500 dark:text-muted-ink">{L('clear', 'Clear')}</button>
          </div>
          <ul className="overflow-hidden rounded-lg border font-mono text-xs" style={{ borderColor: 'rgb(var(--border))' }}>
            {history.map((entry) => (
              <li key={entry.id} className="border-b px-3 py-1.5 last:border-b-0" style={{ borderColor: 'rgb(var(--border))', color: 'rgb(var(--text-subtle))' }}>{entry.text}</li>
            ))}
          </ul>
        </div>
      )}
      <CalculatorNote>{L('note', '🎲 Rolls come from crypto-grade randomness with rejection sampling — no modulo bias, no predictable sequences. Up to 20 dice per roll.')}</CalculatorNote>
    </div>
  )
}
