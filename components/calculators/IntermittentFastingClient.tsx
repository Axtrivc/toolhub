'use client'

import { useEffect, useMemo, useState } from 'react'
import { CalculatorNote } from '@/components/calculator/CalculatorField'
import { ResultActions } from '@/components/ResultActions'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { intermittentFastingCalculatorL10n } from '@/lib/i18n/tools-l10n/intermittent-fasting-calculator'
import { CalculatorField } from '@/components/calculator/CalculatorField'

const tui = makeRegistryTui({ 'intermittent-fasting-calculator': intermittentFastingCalculatorL10n })

// ───────────────────────────────────────────
// Intermittent Fasting Schedule(轻断食时间表)
// ───────────────────────────────────────────

/** 主流断食模型:fast = 断食小时, eat = 进食小时 */
const IF_MODELS = [
  { key: '16:8', fast: 16, eat: 8, blurb: 'The most popular beginner protocol' },
  { key: '18:6', fast: 18, eat: 6, blurb: 'Steadier fat-burning window' },
  { key: '20:4', fast: 20, eat: 4, blurb: 'Warrior diet style, advanced' },
  { key: '14:10', fast: 14, eat: 10, blurb: 'Gentle, female-friendly start' },
] as const

/**
 * 代谢阶段(相对"最后一餐消化结束/断食开始"的小时数)。
 * 数值为研究界的常用经验区间(个体差异大),页面有免责声明。
 */
const IF_PHASES = [
  { from: 0, to: 4, label: 'Digesting', desc: 'Blood sugar & insulin rising', color: 'var(--chart-amber)', labelColor: 'var(--chart-amber-text)' },
  { from: 4, to: 8, label: 'Absorbing', desc: 'Blood sugar falling back', color: 'var(--chart-tan)', labelColor: 'var(--chart-tan-text)' },
  { from: 8, to: 12, label: 'Glycogen use', desc: 'Liver glycogen depleting', color: 'var(--chart-pale)', labelColor: 'var(--chart-pale-text)' },
  { from: 12, to: 16, label: 'Fat burning', desc: 'Fat oxidation rising', color: 'var(--chart-teal)', labelColor: 'var(--chart-teal-text)' },
  { from: 16, to: 24, label: 'Mild ketosis / fat oxidation', desc: 'Mild ketone production & fat oxidation', color: 'var(--chart-ink)', labelColor: 'var(--chart-ink-text)' },
]

/** "HH:MM" → 当日分钟数;非法输入返回 null */
function parseHm(s: string): number | null {
  const m = s.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

/** 当日分钟数 → "h:mm AM/PM" 展示 */
function fmtTime(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  const h24 = Math.floor(m / 60)
  const mm = String(m % 60).padStart(2, '0')
  const ampm = h24 >= 12 ? 'PM' : 'AM'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${mm} ${ampm}`
}

export function IntermittentFastingClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('intermittent-fasting-calculator', locale, key, fb)
  const [model, setModel] = useState<(typeof IF_MODELS)[number]['key']>('16:8')
  const [firstMeal, setFirstMeal] = useState('12:00')
  // 当前时刻(分钟);SSR/首帧 null → 实时状态区显示占位,挂载后每 30s 刷新
  const [nowMin, setNowMin] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => {
      const d = new Date()
      setNowMin(d.getHours() * 60 + d.getMinutes())
    }
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [])

  const md = IF_MODELS.find((m) => m.key === model) ?? IF_MODELS[0]
  const start = parseHm(firstMeal)
  const eatStart = start ?? 720
  const eatEnd = eatStart + md.eat * 60
  const fastEnd = eatEnd + md.fast * 60 // = 次日进食窗开启

  // 实时状态:当前在进食窗还是断食窗 + 剩余时间
  const live = useMemo(() => {
    if (nowMin == null || start == null) return null
    // 以"当日分钟"判断;跨午夜场景按偏移取模比较
    const inWindow = (t: number, lo: number, hi: number) =>
      ((t - lo + 1440) % 1440) < ((hi - lo + 1440) % 1440 || 1440)
    const eating = inWindow(nowMin, eatStart, eatEnd)
    const target = eating ? eatEnd : fastEnd
    // 环绕到「下一个」目标时刻:首餐前的凌晨(如 11:00 → 12:00 开窗)若只向
    // 次日加 1440 会虚报 25h;按 1440 取模恒指向最近一次开窗/关窗
    let diff = Math.round((((target - nowMin) % 1440) + 1440) % 1440)
    if (diff === 0) diff = 1440
    const h = Math.floor(diff / 60)
    const m = diff % 60
    const fastedHours = (((nowMin - eatEnd) % 1440) + 1440) % 1440 / 60
    const phase = eating
      ? null
      : (IF_PHASES.find((p) => fastedHours >= p.from && fastedHours < p.to) ?? IF_PHASES[IF_PHASES.length - 1])
    return { eating, h, m, phase }
  }, [nowMin, start, eatStart, eatEnd, fastEnd])

  // 时间轴:24h 从第一餐起;进食窗(绿)+ 断食分段(黄→绿渐变按代谢阶段)
  const timeline = useMemo(() => {
    const segs: { leftPct: number; widthPct: number; color: string; labelColor: string; label: string; title: string }[] = []
    // 进食窗
    segs.push({
      leftPct: 0,
      widthPct: (md.eat / 24) * 100,
      color: 'var(--chart-coral)',
      labelColor: 'var(--chart-coral-text)',
      label: L('tlEating', 'Eating window'),
      title: `${fmtTime(eatStart)} – ${fmtTime(eatEnd)} (${md.eat}h)`,
    })
    // 断食分段:按代谢阶段切
    for (const p of IF_PHASES) {
      const segStart = md.eat + p.from
      const segEnd = Math.min(md.eat + p.to, md.eat + md.fast)
      if (segStart >= segEnd || segStart >= 24) continue
      const w = Math.min(segEnd, 24) - segStart
      if (w <= 0) continue
      segs.push({
        leftPct: (segStart / 24) * 100,
        widthPct: (w / 24) * 100,
        color: p.color,
        labelColor: p.labelColor,
        label: L(`phase${p.from}`, p.label),
        title: `${L(`phase${p.from}`, p.label)} · ${L(`phaseDesc${p.from}`, p.desc)} (+${p.from}h fasted)`,
      })
    }
    return segs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [md.eat, md.fast, eatStart, eatEnd, locale])

  const summary = useMemo(() => {
    const lines = [
      L('summaryTitle', 'Intermittent Fasting Schedule'),
      `  ${L('sProtocol', 'Protocol')}: ${model} (${md.fast}h fast / ${md.eat}h eat)`,
      `  ${L('sFirstMeal', 'First meal')}: ${fmtTime(eatStart)}`,
      `  ${L('sEatingWindow', 'Eating window')}: ${fmtTime(eatStart)} – ${fmtTime(eatEnd)}`,
      `  ${L('sFastingWindow', 'Fasting window')}: ${fmtTime(eatEnd)} – ${fmtTime(fastEnd)} (${md.fast}h)`,
    ]
    if (live) {
      lines.push(
        `  ${L('sNow', 'Now')}: ${live.eating ? L('sEating', 'Eating window open') : L('sFasting', 'Fasting')} — ${live.h}h ${live.m}m ${live.eating ? L('sUntilClose', 'until it closes') : L('sUntilOpen', 'until it opens')}`,
      )
    }
    return lines.join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, md.eat, md.fast, eatStart, eatEnd, fastEnd, live, locale])

  const csvContent = useMemo(
    () =>
      '\uFEFF' +
      [
        [L('csvField', 'Field'), L('csvValue', 'Value')],
        [L('sProtocol', 'Protocol'), `${model} (${md.fast}h fast / ${md.eat}h eat)`],
        [L('sFirstMeal', 'First meal'), fmtTime(eatStart)],
        [L('sEatingWindow', 'Eating window'), `${fmtTime(eatStart)} - ${fmtTime(eatEnd)}`],
        [L('sFastingWindow', 'Fasting window'), `${fmtTime(eatEnd)} - ${fmtTime(fastEnd)}`],
        // 与页面明细表同口径:超出断食时长的阶段不导出(否则出现倒挂区间)
        ...IF_PHASES.filter((p) => p.from < md.fast).map((p) => [
          `${L(`phase${p.from}`, p.label)} (+${p.from}h fasted)`,
          `${fmtTime(eatEnd + p.from * 60)} – ${fmtTime(eatEnd + Math.min(p.to, md.fast) * 60)}`,
        ]),
      ]
        .map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(','))
        .join('\n'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [model, md.eat, md.fast, eatStart, eatEnd, fastEnd, locale],
  )

  const inputStyle = {
    borderColor: 'rgb(var(--border-strong))',
    backgroundColor: 'rgb(var(--bg-card))',
    color: 'rgb(var(--text))',
  }

  return (
    <div className="space-y-6">
      {/* 断食模型选择 */}
      <div>
        <span className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
          {L('model', 'Fasting protocol')}
        </span>
        <div className="flex flex-wrap gap-2">
          {IF_MODELS.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setModel(m.key)}
              aria-pressed={model === m.key}
              className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                model === m.key
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800'
              }`}
              style={model === m.key ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}
            >
              {m.key}
              <span className="ml-1.5 text-xs font-normal opacity-75">
                {L(`opt${m.key.replace(':', '-')}`, `${m.fast}h fast`)}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
          {L(`blurb${md.key.replace(':', '-')}`, md.blurb)}
        </p>
      </div>

      {/* 第一餐时间 */}
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <div>
          <label htmlFor="first-meal" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {L('firstMeal', 'First meal of the day')}
          </label>
          <input
            id="first-meal"
            type="time"
            value={firstMeal}
            onChange={(e) => setFirstMeal(e.target.value)}
            className="w-full rounded-lg border p-3 shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
            style={inputStyle}
          />
        </div>
        <div className="flex flex-col justify-center gap-1 rounded-lg border p-3" style={{ borderColor: 'rgb(var(--border-strong))' }}>
          <span className="text-xs font-medium uppercase tracking-wide" style={{ color: 'rgb(var(--text-subtle))' }}>
            {L('eatingWindow', 'Eating window')} · {md.eat}h
          </span>
          <span className="text-lg font-bold tabular-nums" style={{ color: 'rgb(var(--text))' }}>
            {fmtTime(eatStart)} → {fmtTime(eatEnd)}
          </span>
          <span className="text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
            {L('fastingWindow', 'Fasting window')}: {fmtTime(eatEnd)} → {fmtTime(fastEnd)} ({md.fast}h)
          </span>
        </div>
      </div>

      {/* 实时状态卡(挂载后填充;SSR 占位保证水合一致):横幅文案与配色随当前代谢阶段切换 */}
      <div
        className="rounded-xl border p-4 text-center"
        style={{
          borderColor: live ? (live.eating ? 'rgb(var(--primary) / 0.4)' : `color-mix(in srgb, ${live.phase?.color ?? 'var(--chart-teal)'} 40%, transparent)`) : 'rgb(var(--border-strong))',
          backgroundColor: live ? (live.eating ? 'rgb(var(--primary) / 0.06)' : `color-mix(in srgb, ${live.phase?.color ?? 'var(--chart-teal)'} 12%, transparent)`) : 'rgb(var(--bg-subtle))',
        }}
        role="status"
        aria-live="polite"
      >
        {live ? (
          <>
            <div
              className="text-sm font-bold uppercase tracking-wide"
              style={{ color: live.eating ? '#2563eb' : (live.phase?.labelColor ?? '#16a34a') }}
            >
              {live.eating
                ? L('statusEating', '🥗 Eating window — digestion active')
                : `${L('statusFastingLabel', '🌙 Fasting')} — ${L(`phase${live.phase?.from ?? 0}`, live.phase?.label ?? 'Digesting')}`}
            </div>
            <div className="mt-1 font-serif text-2xl font-normal tabular-nums" style={{ color: live.eating ? 'rgb(var(--primary))' : (live.phase?.labelColor ?? 'var(--positive-text)') }}>
              {live.h}h {live.m}m
            </div>
            <div className="text-xs" style={{ color: 'rgb(var(--text-muted))' }}>
              {live.eating
                ? L('untilClose', 'until your fasting window starts')
                : `${L(`phaseDesc${live.phase?.from ?? 0}`, live.phase?.desc ?? '')} · ${L('untilOpen', 'until your eating window opens')}`}
            </div>
          </>
        ) : (
          <div className="text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>
            {L('statusLoading', 'Loading your live countdown…')}
          </div>
        )}
      </div>

      {/* 24h 时间轴:进食窗 + 代谢阶段分段 */}
      <div>
        <h3 className="mb-2 text-sm font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>
          {L('timelineTitle', 'Your 24-hour metabolic timeline')}
        </h3>
        <div className="relative h-9 w-full overflow-hidden rounded-lg border" style={{ borderColor: 'rgb(var(--border-strong))' }}>
          {timeline.map((s, i) => (
            <div
              key={i}
              className="absolute inset-y-0 flex items-center justify-center overflow-hidden"
              style={{ left: `${s.leftPct}%`, width: `${s.widthPct}%`, backgroundColor: s.color }}
              title={s.title}
            >
              <span className="truncate px-1 text-[10px] font-bold sm:text-xs" style={{ color: s.labelColor }}>{s.label}</span>
            </div>
          ))}
          {/* 当前时刻游标(挂载后显示) */}
          {nowMin != null && start != null && (
            <div
              className="absolute inset-y-0 w-0.5 bg-slate-900 dark:bg-white"
              style={{ left: `${(((nowMin - eatStart + 1440) % 1440) / 1440) * 100}%` }}
              title={L('nowCursor', 'Now')}
            />
          )}
        </div>
        <div className="mt-1 flex justify-between text-[10px]" style={{ color: 'rgb(var(--text-subtle))' }}>
          <span>{fmtTime(eatStart)}</span>
          <span>+6h</span>
          <span>+12h</span>
          <span>+18h</span>
          <span>{fmtTime(eatStart + 24 * 60)}</span>
        </div>
      </div>

      {/* 代谢阶段明细 */}
      <div className="overflow-x-auto rounded-lg border" style={{ borderColor: 'rgb(var(--border-strong))' }}>
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase" style={{ backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text-subtle))' }}>
            <tr>
              <th scope="col" className="px-3 py-2">{L('thPhase', 'Phase')}</th>
              <th scope="col" className="px-3 py-2">{L('thWhen', 'When (fasted hours)')}</th>
              <th scope="col" className="px-3 py-2">{L('thClock', 'Clock time')}</th>
              <th scope="col" className="px-3 py-2">{L('thWhat', 'What happens')}</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'rgb(var(--border))' }}>
            {IF_PHASES.map((p) => {
              const clipped = Math.min(p.to, md.fast)
              if (p.from >= md.fast) return null
              return (
                <tr key={p.label}>
                  <td className="px-3 py-2 font-medium">
                    <span aria-hidden="true" className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ backgroundColor: p.color }} />
                    <span style={{ color: 'rgb(var(--text))' }}>{L(`phase${p.from}`, p.label)}</span>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text-muted))' }}>+{p.from}h – +{clipped}h</td>
                  <td className="px-3 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text-muted))' }}>
                    {fmtTime(eatEnd + p.from * 60)} – {fmtTime(eatEnd + clipped * 60)}
                  </td>
                  <td className="px-3 py-2 text-xs" style={{ color: 'rgb(var(--text-muted))' }}>{L(`phaseDesc${p.from}`, p.desc)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <ResultActions
        summary={summary}
        filename="intermittent-fasting-schedule.csv"
        downloadContent={csvContent}
        mime="text/csv;charset=utf-8;"
        copyLabel={L('copySummary', 'Copy Summary')}
      />

      <CalculatorNote>
        {L('note', '⏰ Phase timings (fat oxidation ramping ~12h+, mild ketosis / fat oxidation ≈ 16h+) are research-informed estimates — actual metabolic switches vary with what and how much you eat, activity, and your body. This scheduler is general information, not medical advice; pregnant/nursing, diabetic, or underweight people should consult a doctor before extended fasting.')}
      </CalculatorNote>
    </div>
  )
}
