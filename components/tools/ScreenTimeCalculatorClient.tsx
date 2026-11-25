'use client'

import { useMemo, useState } from 'react'
import { CalculatorField, CalculatorNote, ResultCard } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { fmtNum, toNumStrict } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { ScreenTimeCalculatorL10n } from '@/lib/i18n/tools-l10n/screen-time-calculator'

const tui = makeRegistryTui({ 'screen-time-calculator': ScreenTimeCalculatorL10n })

// ── 屏幕时间计算器 ──
export function ScreenTimeCalculatorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('screen-time-calculator', locale, key, fb)
  const [hours, setHours] = useState('4')
  const [age, setAge] = useState('30')

  const stats = useMemo(() => {
    // B1 粘贴宽容:toNumStrict 同口径;NaN 由下方 isFinite 守卫显式拦截
    const h = toNumStrict(hours)
    const a = toNumStrict(age)
    if (!Number.isFinite(h) || h <= 0 || h > 24 || !Number.isFinite(a) || a <= 0 || a > 120) return null
    const perYearDays = (h * 365) / 24
    const toLife = 80 - Math.min(a, 79)
    // 清醒年:每天 h 小时占 16 小时清醒时间的 h/16,乘剩余年数
    const yearsAwake = (h / 16) * toLife
    const reclaimOne = (1 / 16) * toLife
    return { perYearDays, yearsAwake, reclaimOne, toLife, dailyPct: (h / 16) * 100 }
  }, [hours, age])

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorField id="st-hours" label={L('hoursLabel', 'Screen hours per day')} value={hours} onChange={setHours} placeholder="4" />
        <CalculatorField id="st-age" label={L('ageLabel', 'Your age')} value={age} onChange={setAge} placeholder="30" />
      </div>

      {stats ? (
        // ResultCard 自带 role=status(逐卡播报);外层再挂 live 会嵌套双报,这里只做布局
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ResultCard label={L('perYear', 'Per year that is…')} highlight value={`${fmtNum(stats.perYearDays, 0)} ${L('fullDays', 'full days')}`} />
          <ResultCard label={L('dailyShare', 'Share of waking hours')} value={`${fmtNum(stats.dailyPct, 0)}%`} />
          <ResultCard
            label={L('restOfLife', 'Over the next {n} years').replace('{n}', String(stats.toLife))}
            value={`${fmtNum(stats.yearsAwake, 1)} ${L('yearsAwake', 'years awake-time')}`}
          />
          <ResultCard
            label={L('reclaim', 'Reclaiming just 1 h/day for {n} years').replace('{n}', String(stats.toLife))}
            value={`+${fmtNum(stats.reclaimOne, 1)} ${L('yearsBack', 'years back')}`}
          />
        </div>
      ) : (
        <p className="text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>{L('invalid', 'Enter valid hours (0-24) and age')}</p>
      )}

      <ResultActions
        summary={stats ? L('summaryLine', '{hours} h/day → {days} full days/year').replace('{hours}', hours).replace('{days}', fmtNum(stats.perYearDays, 0)) : ''}
        filename="screen-time.txt"
        downloadContent={stats
          ? L('summaryFull', '{hours} h/day → {days} full days/year; ~{awake} waking years over the next {life} years')
              .replace('{hours}', hours)
              .replace('{days}', fmtNum(stats.perYearDays, 0))
              .replace('{awake}', fmtNum(stats.yearsAwake, 1))
              .replace('{life}', String(stats.toLife))
          : ''}
        copyLabel={L('copySummary', 'Copy Summary')}
      />
      <CalculatorNote>{L('note', '📱 Averages assume 16 waking hours/day. US adults average about 4.5-5 hours on mobile alone; adding TV pushes total screen time past 7 hours.')}</CalculatorNote>
    </div>
  )
}
