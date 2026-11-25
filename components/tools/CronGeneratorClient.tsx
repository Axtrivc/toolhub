'use client'

import { useMemo, useState } from 'react'
import { CalculatorField, CalculatorNote, ResultCard } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { describeCron } from '@/lib/cron'
import { selVars } from './batch13Tools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { CronExpressionGeneratorL10n } from '@/lib/i18n/tools-l10n/cron-expression-generator'

const tui = makeRegistryTui({ 'cron-expression-generator': CronExpressionGeneratorL10n })

// ── Cron 表达式生成器 ──
export function CronGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('cron-expression-generator', locale, key, fb)
  const [preset, setPreset] = useState<'everyNMin' | 'hourly' | 'daily' | 'weekdays' | 'weekly' | 'custom'>('everyNMin')
  const [minutes, setMinutes] = useState(15)
  const [hour, setHour] = useState(3)
  const [minuteOfHour, setMinuteOfHour] = useState(0)
  const [weekday, setWeekday] = useState(1)

  const expr = useMemo(() => {
    switch (preset) {
      case 'everyNMin': return minutes === 1 ? '* * * * *' : `*/${minutes} * * * *`
      case 'hourly': return `${minuteOfHour} * * * *`
      case 'daily': return `${minuteOfHour} ${hour} * * *`
      case 'weekdays': return `${minuteOfHour} ${hour} * * 1-5`
      case 'weekly': return `${minuteOfHour} ${hour} * * ${weekday}`
      default: return '* * * * *'
    }
  }, [preset, minutes, hour, minuteOfHour, weekday])

  // 复用站内 cron 引擎做人类可读描述与未来触发时间
  const description = useMemo(() => {
    try {
      return describeCron(expr, locale)
    } catch {
      return expr
    }
  }, [expr, locale])

  const presets: Array<[typeof preset, string]> = [
    ['everyNMin', L('pEveryN', 'Every N minutes')],
    ['hourly', L('pHourly', 'Hourly')],
    ['daily', L('pDaily', 'Daily at time')],
    ['weekdays', L('pWeekdays', 'Weekdays at time')],
    ['weekly', L('pWeekly', 'Weekly on day')],
  ]
  // 星期下拉的可见文案走 tui 本地化(0=周日),表达式本身仍用数字字段
  const dayNames = Array.from({ length: 7 }, (_, i) => L(`day${i}`, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {presets.map(([key, label]) => (
          <button key={key} type="button" onClick={() => setPreset(key)} aria-pressed={preset === key}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              preset === key || (preset === 'custom' && false) ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300' : ''
            }`}
            style={preset === key ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-3" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        {preset === 'everyNMin' && (
          <CalculatorField id="cg-min" label={L('everyNLabel', 'Run every N minutes')} value={String(minutes)} onChange={(v) => setMinutes(Math.min(59, Math.max(1, Number(v) || 1)))} placeholder="15" />
        )}
        {(preset === 'hourly' || preset === 'daily' || preset === 'weekdays' || preset === 'weekly') && (
          <>
            {preset !== 'hourly' && (
              <CalculatorField id="cg-hour" label={L('hourLabel', 'Hour (0-23)')} value={String(hour)} onChange={(v) => setHour(Math.min(23, Math.max(0, Number(v) || 0)))} placeholder="3" />
            )}
            {/* hourly 也需要 :MM 分钟位(正文承诺 "hourly at :MM"),此前无输入只能用残留值 */}
            <CalculatorField id="cg-mof" label={L('minuteLabel', 'Minute (0-59)')} value={String(minuteOfHour)} onChange={(v) => setMinuteOfHour(Math.min(59, Math.max(0, Number(v) || 0)))} placeholder="0" />
          </>
        )}
        {preset === 'weekly' && (
          <div>
            <label htmlFor="cg-dow" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('dayLabel', 'Day of week')}</label>
            <select id="cg-dow" value={weekday} onChange={(e) => setWeekday(Number(e.target.value))} className="w-full rounded-lg border p-3" style={selVars}>
              {dayNames.map((d, i) => <option key={d} value={i}>{d}</option>)}
            </select>
          </div>
        )}
      </div>

      <div role="status" aria-live="polite" className="space-y-3">
        <ResultCard label={L('expression', 'Cron expression')} highlight value={expr} />
        <ResultCard label={L('readable', 'Human-readable')} value={description} />
      </div>

      <div className="flex items-center gap-3">
        <CopyButton value={expr} />
        <ResultActions summary={`${expr}\n${description}`} filename="cron.txt" downloadContent={`${expr}\n${description}`} mime="text/plain;charset=utf-8;" copyLabel={L('copySummary', 'Copy Summary')} />
      </div>
      <CalculatorNote>{L('note', '⏰ Standard 5-field Vixie cron syntax — works in crontab, GitHub Actions (with minute granularity), Kubernetes CronJobs, and most schedulers. Quartz users: prepend a seconds field.')}</CalculatorNote>
    </div>
  )
}
