'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { randInt } from './batch14FunTools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { WheelSpinnerL10n } from '@/lib/i18n/tools-l10n/wheel-spinner'
import { CalculatorField } from '@/components/calculator/CalculatorField'

const tui = makeRegistryTui({ 'wheel-spinner': WheelSpinnerL10n })

// ── 转盘选择器 ──
const WHEEL_COLORS = ['#cc785c', '#3d3d3a', '#5db8a6', '#e8a55a', '#8e8b82', '#a9583e', '#aacaaf', '#aa825c', '#65625d', '#dca38f', '#30776b', '#c4b7a3']

export function WheelSpinnerClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('wheel-spinner', locale, key, fb)
  const sample = getCalculatorSample('wheel-spinner')
  const [itemsText, setItemsText] = useState(sample?.items ?? '')
  const [angle, setAngle] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [winner, setWinner] = useState('')
  const spinRef = useRef(0)
  // 抽奖动画的 setTimeout 句柄:unmount 时清掉,避免对已卸载组件 setState
  const spinTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (spinTimer.current !== null) clearTimeout(spinTimer.current) }, [])

  const items = useMemo(
    () => itemsText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 12),
    [itemsText],
  )
  // 超出上限的行数:输入不静默丢弃 —— 有多少被忽略直接告诉用户
  const rawCount = useMemo(() => itemsText.split('\n').map((x) => x.trim()).filter(Boolean).length, [itemsText])
  const overflowCount = Math.max(0, rawCount - items.length)

  const spin = useCallback(() => {
    if (items.length < 2 || spinning) return
    setSpinning(true)
    setWinner('')
    const pick = randInt(items.length)
    // 目标角度:让选中扇区停在指针(顶部)。每圈 +5 转保证动画感
    const seg = 360 / items.length
    const target = 360 * 5 + (360 - (pick * seg + seg / 2))
    spinRef.current += target - (spinRef.current % 360) + 360
    setAngle(spinRef.current)
    if (spinTimer.current !== null) clearTimeout(spinTimer.current)
    spinTimer.current = setTimeout(() => {
      setWinner(items[pick])
      setSpinning(false)
    }, 4200)
  }, [items, spinning])

  const gradient = items.length > 0
    ? `conic-gradient(${items.map((it, i) => `${WHEEL_COLORS[i % WHEEL_COLORS.length]} ${(i * 360) / items.length}deg ${((i + 1) * 360) / items.length}deg`).join(', ')})`
    : 'conic-gradient(rgb(var(--bg-subtle)) 0deg 360deg)'

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[auto_1fr]">
        {/* 转盘 */}
        <div className="mx-auto">
          <div className="relative h-64 w-64">
            <div aria-hidden="true" className="absolute left-1/2 top-[-8px] z-10 -translate-x-1/2 text-2xl" style={{ color: 'rgb(var(--text))' }}>▼</div>
            <div
              role="img"
              aria-label={L('wheelAlt', 'Prize wheel') + ': ' + items.join(', ')}
              className="h-full w-full rounded-full border-8 shadow-lg transition-transform duration-[4000ms] motion-reduce:transition-none"
              style={{
                background: gradient,
                borderColor: 'rgb(var(--bg-card))',
                transform: `rotate(${angle}deg)`,
                transitionTimingFunction: 'cubic-bezier(0.15, 0.9, 0.25, 1)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {items.map((label, i) => {
                const segDeg = 360 / items.length
                const midDeg = i * segDeg + segDeg / 2
                return (
                  <span
                    key={i}
                    aria-hidden="true"
                    data-wheel-label={label}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      transform: `translate(-50%, -50%) rotate(${midDeg}deg) translateY(-86px)`,
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: items.length <= 6 ? '12px' : items.length <= 9 ? '11px' : '10px',
                      textShadow: '0 1px 3px rgba(0,0,0,0.55)',
                      whiteSpace: 'nowrap',
                      textAlign: 'center',
                      maxWidth: items.length <= 6 ? '96px' : items.length <= 9 ? '80px' : '64px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {label}
                  </span>
                )
              })}
            </div>
            <button
              type="button" onClick={spin} disabled={items.length < 2 || spinning}
              className="absolute left-1/2 top-1/2 z-10 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white text-sm font-bold text-slate-800 transition-colors disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-800 dark:text-slate-100"
            >
              {L('spin', 'Spin')}
            </button>
          </div>
          {winner && !spinning && (
            <div
              role="status"
              aria-live="polite"
              className="mt-4 rounded-xl border px-6 py-4 text-center"
              style={{ borderColor: 'rgb(var(--primary) / 0.3)', backgroundColor: 'rgb(var(--primary) / 0.06)' }}
            >
              <div className="text-[10px] font-medium uppercase tracking-widest" style={{ color: 'rgb(var(--text-subtle))' }}>
                {L('winnerLabel', 'Winner')}
              </div>
              <div className="mt-1 text-2xl font-bold" style={{ color: 'rgb(var(--primary))' }}>
                🎉 {winner}
              </div>
            </div>
          )}
        </div>

        {/* 选项输入 */}
        <div>
          <label htmlFor="ws-items" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('itemsLabel', 'Options — one per line (max 12)')}</label>
          <textarea id="ws-items" value={itemsText} onChange={(e) => setItemsText(e.target.value)} rows={10}
            placeholder={'Pizza\nSushi\nTacos\nBurgers'}
            className="w-full rounded-lg border p-4 text-sm outline-none transition focus:ring-2" style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
          <p className="mt-1 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
            {overflowCount > 0
              ? L('itemsOverflow', '{extra} more ignored — the wheel holds max 12').replace('{extra}', String(overflowCount))
              : L('itemsHint', '{n} options on the wheel').replace('{n}', String(items.length))}
          </p>
        </div>
      </div>
      <CalculatorNote>{L('note', '🎡 The winning sector is drawn with crypto-grade randomness before the wheel animates to it — pretty motion on top of genuinely fair selection.')}</CalculatorNote>
    </div>
  )
}
