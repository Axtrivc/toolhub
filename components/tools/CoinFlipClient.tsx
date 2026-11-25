'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CalculatorNote, ResultCard } from '../calculator/CalculatorField'
import { fmtNum } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { randInt } from './batch14FunTools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { CoinFlipL10n } from '@/lib/i18n/tools-l10n/coin-flip'

const tui = makeRegistryTui({ 'coin-flip': CoinFlipL10n })

// ── 抛硬币 ──
export function CoinFlipClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('coin-flip', locale, key, fb)
  const [result, setResult] = useState<'H' | 'T' | null>(null)
  const [tally, setTally] = useState({ H: 0, T: 0 })
  const [flipping, setFlipping] = useState(false)
  // 动画期间的 setTimeout 句柄:flip 中防重入(快速连点不再排队多个回环),
  // unmount 时清掉避免对已卸载组件 setState
  const flipTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (flipTimer.current !== null) clearTimeout(flipTimer.current) }, [])

  const flip = useCallback(() => {
    if (flipping) return
    setFlipping(true)
    flipTimer.current = setTimeout(() => {
      const r = randInt(2) === 0 ? 'H' : 'T'
      setResult(r)
      setTally((t) => ({ ...t, [r]: t[r] + 1 }))
      setFlipping(false)
    }, 450)
  }, [flipping])

  const total = tally.H + tally.T
  // 硬币面单行大字:es/de 的 LANZAR/WERFEN(6 字母)与英文回退 HEADS/TAILS(5 字母)
  // 在固定 text-6xl 下会横向溢出 176px 圆面(es/de 桌面截图已证实)——按长度降一档
  const face = flipping ? '…' : result === null ? L('tapFlip', 'FLIP') : result === 'H' ? L('heads', 'HEADS') : L('tails', 'TAILS')

  return (
    <div className="space-y-6">
      <div className="flex justify-center">
        <button type="button" onClick={flip}
          className={`flex h-44 w-44 items-center justify-center rounded-full border-8 font-black transition-transform duration-300 ${
            face.length > 4 ? 'text-4xl' : 'text-6xl'
          } ${flipping ? '[transform:rotateY(180deg)_scale(0.9)]' : ''}`}
          style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}>
          {face}
        </button>
      </div>

      <div className="flex justify-center">
        <button type="button" onClick={flip} className="btn btn-primary px-8">{L('flipBtn', 'Flip coin')}</button>
      </div>

      {total > 0 && (
        <div role="status" aria-live="polite" className="grid grid-cols-3 gap-3 sm:max-w-md sm:mx-auto">
          <ResultCard label={L('headsN', 'Heads')} value={String(tally.H)} />
          <ResultCard label={L('tailsN', 'Tails')} value={String(tally.T)} />
          <ResultCard label={L('headsShare', 'Heads %')} value={`${fmtNum((tally.H / total) * 100, 1)}%`} highlight />
        </div>
      )}
      <CalculatorNote>{L('note', '🪙 Each flip draws from crypto-grade entropy — statistically indistinguishable from a fair coin over any session length. The running percentage converges to 50% as expected.')}</CalculatorNote>
    </div>
  )
}
