'use client'

import { useEffect, useMemo, useState } from 'react'
import { CalculatorField, CalculatorNote } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { SleepCalculatorL10n } from '@/lib/i18n/tools-l10n/sleep-calculator'

const tui = makeRegistryTui({ 'sleep-calculator': SleepCalculatorL10n })

// ── 睡眠周期计算器 ──
function fmtClock(d: Date): string {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function SleepCalculatorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('sleep-calculator', locale, key, fb)
  // mode: wakeAt=我知道起床时间,求入睡点;sleepNow=我现在睡,求起床点
  const [mode, setMode] = useState<'wakeAt' | 'sleepAt'>('wakeAt')
  const [time, setTime] = useState('07:00')

  // 挂载后才计算建议:SSR/静态导出首帧不渲染任何依赖当下时间的内容(fmtClock 走
  // toLocaleTimeString,构建机与用户设备 locale/TZ 不同会造成 hydration 不一致)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const suggestions = useMemo(() => {
    if (!mounted || !time) return []
    const [h, m] = time.split(':').map(Number)
    if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return []
    // 15 分钟入睡潜伏期 + 6 个周期候选(4-9 个,90 分钟/个)
    const base = new Date()
    base.setHours(h, m, 0, 0)
    if (mode === 'wakeAt') {
      return [9, 8, 7, 6, 5, 4].map((cycles) => {
        const d = new Date(base.getTime())
        d.setMinutes(d.getMinutes() - cycles * 90 - 15)
        const wrapped = d.getDate() !== base.getDate()
        return { cycles, clock: fmtClock(d), tag: wrapped ? L('previousNight', '(previous night)') : '' }
      })
    }
    return [4, 5, 6, 7, 8, 9].map((cycles) => {
      const d = new Date(base.getTime())
      d.setMinutes(d.getMinutes() + cycles * 90 + 15)
      const wrapped = d.getDate() !== base.getDate()
      return { cycles, clock: fmtClock(d), tag: wrapped ? L('nextDay', '(next day)') : '' }
    })
  }, [mounted, time, mode, locale])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {([
          ['wakeAt', L('modeWake', 'I want to wake up at…')],
          ['sleepAt', L('modeSleep', 'I will go to bed now/at…')],
        ] as const).map(([m, label]) => (
          <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              mode === m ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300' : ''
            }`}
            style={mode === m ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
            {label}
          </button>
        ))}
      </div>

      <div className="max-w-xs">
        <CalculatorField id="sleep-time" type="text" label={mode === 'wakeAt' ? L('wakeTime', 'Wake-up time') : L('bedTime', 'Bed time')}
          value={time} onChange={setTime} placeholder="07:00" />
      </div>

      <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {suggestions.map(({ cycles, clock, tag }) => {
          const hoursSlept = ((cycles * 90) / 60).toFixed(1).replace(/\.0$/, '')
          const best = cycles === 6 || cycles === 5
          return (
            <div key={cycles}
              className={`rounded-xl border p-5 text-center shadow-sm ${best ? 'border-primary/20 bg-surface-card' : 'border-border bg-card'}`}>
              <div className="text-sm" style={{ color: 'rgb(var(--text-muted))' }}>
                {mode === 'wakeAt' ? L('fallAsleepBy', 'Fall asleep by') : L('wakeUpAt', 'Wake up at')}
              </div>
              <div className="mt-1 font-serif text-3xl font-normal tabular-nums" style={{ color: 'rgb(var(--text))' }}>
                {clock} {tag && <span className="text-sm font-normal" style={{ color: 'rgb(var(--text-subtle))' }}>{tag}</span>}
              </div>
              <div className="mt-1 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
                {cycles} {L('cyclesN', 'cycles')} · {hoursSlept} h{best ? ` · ${L('recommended', 'recommended')}` : ''}
              </div>
            </div>
          )
        })}
        {mounted && suggestions.length === 0 && (
          <p className="text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>{L('invalidTime', 'Enter a valid time like 07:00')}</p>
        )}
      </div>

      <CalculatorNote>
        {L('note', '😴 A sleep cycle runs about 90 minutes. Waking at cycle boundaries feels far easier than mid-deep-sleep. Estimates assume ~15 minutes to fall asleep — adjust if you typically drift off faster or slower.')}
      </CalculatorNote>
    </div>
  )
}
