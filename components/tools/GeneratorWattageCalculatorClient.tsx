'use client'

import { useMemo, useState } from 'react'
import { ResultCard, CalculatorNote } from '../calculator/CalculatorField'
import { PresetChips } from '../calculator/PresetChips'
import { ResultActions } from '../ResultActions'
import { LoadSampleButton } from '../LoadSampleButton'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { GeneratorWattageCalculatorL10n } from '@/lib/i18n/tools-l10n/generator-wattage-calculator'

const tui = makeRegistryTui({ 'generator-wattage-calculator': GeneratorWattageCalculatorL10n })

/** 电器预设:运行瓦 / 启动浪涌瓦(典型值,取自厂商负载表区间中位) */
const APPLIANCES: { id: string; label: string; run: number; surge: number }[] = [
  { id: 'fridge', label: 'Refrigerator / freezer', run: 700, surge: 2200 },
  { id: 'furnace', label: 'Furnace fan (½ hp)', run: 800, surge: 2350 },
  { id: 'windowAC', label: 'Window AC (10,000 BTU)', run: 1200, surge: 3600 },
  { id: 'sumpPump', label: 'Sump pump (½ hp)', run: 1050, surge: 2150 },
  { id: 'wellPump', label: 'Well pump (¾ hp)', run: 1500, surge: 3000 },
  { id: 'microwave', label: 'Microwave (1,000 W)', run: 1000, surge: 1000 },
  { id: 'coffeeMaker', label: 'Coffee maker', run: 1000, surge: 1000 },
  { id: 'washer', label: 'Washing machine', run: 1200, surge: 2300 },
  { id: 'spaceHeater', label: 'Space heater', run: 1500, surge: 1500 },
  { id: 'range', label: 'Electric range (1 burner)', run: 2000, surge: 2000 },
  { id: 'waterHeater', label: 'Electric water heater', run: 4000, surge: 4000 },
  { id: 'hairDryer', label: 'Hair dryer', run: 1500, surge: 1500 },
  { id: 'circularSaw', label: 'Circular saw (7¼ in)', run: 1500, surge: 2400 },
  { id: 'garageOpener', label: 'Garage door opener (½ hp)', run: 875, surge: 2350 },
  { id: 'tv', label: 'LED TV', run: 120, surge: 120 },
  { id: 'lights', label: 'LED lights (×10)', run: 100, surge: 100 },
  { id: 'laptop', label: 'Laptop + chargers', run: 150, surge: 150 },
]

/** 市售便携/全屋发电机常见功率档(瓦)—— 与公式声明的 12 档一致 */
const STANDARD_SIZES = [2000, 3000, 4000, 5000, 6500, 7500, 10000, 12000, 15000, 18000, 22000, 24000]

const PRESETS: { label: string; on: string[] }[] = [
  { label: 'Outage basics', on: ['fridge', 'lights', 'tv', 'laptop'] },
  { label: 'Storm kit', on: ['fridge', 'furnace', 'sumpPump', 'microwave', 'lights'] },
  { label: 'Job site', on: ['circularSaw', 'lights', 'coffeeMaker', 'laptop'] },
]

type QtyMap = Record<string, number>

export function GeneratorWattageCalculatorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('generator-wattage-calculator', locale, key, fb)
  const [qty, setQty] = useState<QtyMap>({ fridge: 1, lights: 1 })
  const sample = getCalculatorSample('generator-wattage-calculator')

  const loadSample = () => {
    if (!sample) return
    const next: QtyMap = {}
    for (const [k, val] of Object.entries(sample)) {
      const n = parseInt(val, 10)
      if (Number.isFinite(n) && n > 0) next[k] = n
    }
    setQty(next)
  }

  // 与工厂一致:有任何勾选即出现 Reset,一键回到空选状态
  const hasSelection = Object.keys(qty).some((k) => (qty[k] ?? 0) > 0)
  const handleReset = () => setQty({})

  const setOne = (id: string, v: number) => {
    setQty((prev) => {
      const next = { ...prev }
      const clamped = Math.max(0, Math.min(9, Math.round(v)))
      if (clamped === 0) delete next[id]
      else next[id] = clamped
      return next
    })
  }

  const result = useMemo(() => {
    let running = 0
    let surgeExtra = 0
    for (const a of APPLIANCES) {
      const q = qty[a.id] ?? 0
      if (q <= 0) continue
      running += a.run * q
      // 浪涌按"最大一台(批)电机同时启动、其余已运行"口径
      surgeExtra = Math.max(surgeExtra, (a.surge - a.run) * q)
    }
    if (running <= 0) return null
    const surge = running + surgeExtra
    const rec = STANDARD_SIZES.find((s) => s >= surge)
    return { running, surge, rec: rec ?? null }
  }, [qty])

  const fmtW = (n: number) => `${n.toLocaleString('en-US')} W`
  const summaryText = result
    ? `${L('runningLoad', 'Running load')}: ${fmtW(result.running)} | ${L('surgeLoad', 'Starting surge')}: ${fmtW(result.surge)} | ${L('recommended', 'Recommended generator')}: ${result.rec ? fmtW(result.rec) : '—'}`
    : ''

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>
          {L('pickAppliances', 'Pick what you need to run')}
        </span>
        <div className="flex items-center gap-2">
          {hasSelection && (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border px-3 py-1.5 text-sm transition-colors hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
              style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}
            >
              {L('reset', 'Reset')}
            </button>
          )}
          {sample && <LoadSampleButton onLoad={loadSample} />}
        </div>
      </div>

      {/* 场景预设(与工厂 PresetChips 同款交互/hover/暗色样式) */}
      <PresetChips
        presets={PRESETS.map((p) => {
          const values: Record<string, string> = {}
          for (const id of p.on) values[id] = '1'
          return { label: p.label, values }
        })}
        labelOf={(fb, i) => L(`preset.${i}`, fb)}
        onApply={(values) => {
          const next: QtyMap = {}
          for (const id of Object.keys(values)) next[id] = 1
          setQty(next)
        }}
      />

      {/* 电器清单:勾选 + 数量 */}
      <div className="grid grid-cols-1 gap-2 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        {APPLIANCES.map((a) => {
          const q = qty[a.id] ?? 0
          return (
            <label
              key={a.id}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-1.5"
              style={{ opacity: q > 0 ? 1 : 0.75 }}
            >
              <span className="flex min-w-0 items-start gap-2">
                <input
                  type="checkbox"
                  checked={q > 0}
                  onChange={(e) => setOne(a.id, e.target.checked ? 1 : 0)}
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                {/* 不截断:375px 下 truncate 会把 "Refrigerator / freezer" 词中截成 "…fr…";允许换行完整展示 */}
                <span className="text-sm leading-snug" style={{ color: 'rgb(var(--text))' }}>
                  {L(`item.${a.id}`, a.label)}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
                <span>{a.run.toLocaleString('en-US')} W</span>
                {q > 0 && (
                  <input
                    type="number"
                    min={1}
                    max={9}
                    value={q}
                    onChange={(e) => setOne(a.id, parseInt(e.target.value, 10) || 0)}
                    aria-label={L('qty', 'Qty')}
                    className="w-14 rounded border px-1.5 py-0.5 text-right"
                    style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
                  />
                )}
              </span>
            </label>
          )
        })}
      </div>

      <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ResultCard label={L('runningLoad', 'Running load')} value={result ? fmtW(result.running) : '—'} />
        <ResultCard label={L('surgeLoad', 'Starting surge')} value={result ? fmtW(result.surge) : '—'} />
        <ResultCard
          label={L('recommended', 'Recommended generator')}
          highlight={!!result && !!result.rec}
          error={!!result && !result.rec}
          value={result ? (result.rec ? fmtW(result.rec) : `⚠️ ${L('tooBig', 'Beyond a single portable unit')}`) : '—'}
        />
      </div>

      <ResultActions
        summary={summaryText}
        filename="generator-sizing.txt"
        downloadContent={summaryText}
        copyLabel={L('copySummary', 'Copy Summary')}
        disabled={!result}
      />

      <CalculatorNote>
        {L(
          'note',
          '⚡ Size to starting watts: motors briefly draw 2-3× their running watts. Start the biggest motor first, then the rest. Inverter generators are safe for electronics; 240 V well pumps and AC compressors need a transfer switch and an electrician.',
        )}
      </CalculatorNote>
    </div>
  )
}
