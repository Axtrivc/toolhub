'use client'

import { useState, useMemo, useCallback } from 'react'
import { CalculatorField, ResultCard, CalculatorNote } from '@/components/calculator/CalculatorField'
import { GaugeChart } from '@/components/charts/GaugeChart'
import { LoadSampleButton } from '@/components/LoadSampleButton'
import { ResultActions } from '@/components/ResultActions'
import { fmtNum } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { Unit, convertInput, LB_PER_KG, parseField, csvEscape, UnitToggle, CalcSelect } from './batch3Calculators.shared'
import { makeRegistryTui, tuiCalc } from '@/lib/i18n/tool-l10n-core'
import { waterIntakeCalculatorL10n } from '@/lib/i18n/tools-l10n/water-intake-calculator'

const tui = makeRegistryTui({ 'water-intake-calculator': waterIntakeCalculatorL10n })

/**
 * Water Intake Calculator —— 每日需水量
 * 口径:35 ml/kg 体重 + 运动 12 ml/min;英制体重先换算成 kg。
 * 输出升/杯/盎司双显(1 ml ≈ 0.033814 US fl oz)。
 */
export function WaterIntakeCalculatorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('water-intake-calculator', locale, key, fb)
  const C = (key: string, fb: string) => tuiCalc(key, locale, fb)

  const [unit, setUnit] = useState<Unit>('metric')
  const [weight, setWeight] = useState('70') // metric: kg / imperial: lb
  const [activity, setActivity] = useState('30') // 运动(分钟/天)
  const [climate, setClimate] = useState<'normal' | 'hot'>('normal')

  const switchUnit = (u: Unit) => {
    if (u === unit) return
    setWeight(convertInput(weight, u === 'imperial' ? 1 / LB_PER_KG : LB_PER_KG))
    setUnit(u)
  }

  const handleLoadSample = useCallback(() => {
    setUnit('metric')
    setWeight('70'); setActivity('30'); setClimate('normal')
  }, [])

  const result = useMemo(() => {
    // B1:体重走 parseField(空串=0 被守卫拦截);运动量空串亦按 0 分钟计(旧语义)
    const kg = unit === 'metric' ? parseField(weight) : parseField(weight) * LB_PER_KG
    const exercise = parseField(activity)
    if (kg <= 0 || !isFinite(kg) || !isFinite(exercise) || exercise < 0) return null
    // 基础 35ml/kg + 运动 12ml/min×30min
    let ml = kg * 35 + exercise * 12
    if (climate === 'hot') ml *= 1.1
    if (!isFinite(ml)) return null
    return { ml }
  }, [unit, weight, activity, climate])

  const wUnit = unit === 'metric' ? 'kg' : 'lb'
  const climateLabel = climate === 'hot'
    ? L('climateHot', 'Hot / humid')
    : L('climateNormal', 'Normal / temperate')

  const summary = useMemo(() => {
    if (!result) return L('emptyState', 'Enter your weight, exercise, and climate to estimate your daily water needs')
    const liters = result.ml / 1000
    return [
      C('summaryTitle', 'Calculation Summary'),
      C('inputsLabel', 'Inputs:'),
      `  ${L('weight', 'Body weight')}: ${weight} ${wUnit}`,
      `  ${L('activity', 'Exercise (min/day)')}: ${activity}`,
      `  ${L('climate', 'Climate')}: ${climateLabel}`,
      C('resultsLabel', 'Results:'),
      `  ${L('outLiters', 'Daily water need')}: ${fmtNum(liters, 2)} ${L('litersPerDay', 'liters/day')}`,
      `  ${L('outCups', 'In cups (250ml)')}: ${fmtNum(liters * 4, 1)} ${L('cupsUnit', 'cups')}`,
      `  ${L('outOz', 'In ounces (US)')}: ${fmtNum(result.ml * 0.0338140227, 1)} ${L('ozUnit', 'oz')}`,
    ].join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, unit, weight, activity, climate, locale])

  const csvContent = useMemo(() => {
    if (!result) return summary
    const liters = result.ml / 1000
    const rows: string[][] = [
      [C('csvField', 'Field'), C('csvType', 'Type'), C('csvValue', 'Value')],
      [L('weight', 'Body weight'), C('csvInput', 'Input'), `${weight} ${wUnit}`],
      [L('activity', 'Exercise (min/day)'), C('csvInput', 'Input'), activity],
      [L('climate', 'Climate'), C('csvInput', 'Input'), climateLabel],
      [L('outLiters', 'Daily water need'), C('csvResult', 'Result'), `${fmtNum(liters, 2)} ${L('litersPerDay', 'liters/day')}`],
      [L('outCups', 'In cups (250ml)'), C('csvResult', 'Result'), `${fmtNum(liters * 4, 1)} ${L('cupsUnit', 'cups')}`],
      [L('outOz', 'In ounces (US)'), C('csvResult', 'Result'), `${fmtNum(result.ml * 0.0338140227, 1)} ${L('ozUnit', 'oz')}`],
    ]
    return '\uFEFF' + rows.map((r) => r.map(csvEscape).join(',')).join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary, result, unit, weight, activity, climate, locale])

  return (
    <div className="space-y-6">
      <UnitToggle unit={unit} onSwitch={switchUnit} L={L} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{C('inputs', 'Inputs')}</span>
        <LoadSampleButton onLoad={handleLoadSample} />
      </div>
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorField id="weight" label={L('weight', 'Body weight')} value={weight} onChange={setWeight} suffix={unit === 'metric' ? 'kg' : 'lb'} placeholder={unit === 'metric' ? '70' : '155'} />
        <CalculatorField id="activity" label={L('activity', 'Exercise (min/day)')} value={activity} onChange={setActivity} suffix="min" placeholder="30" />
        <CalcSelect
          id="climate"
          label={L('climate', 'Climate')}
          value={climate}
          onChange={(v) => setClimate(v as 'normal' | 'hot')}
          options={[
            { label: L('climateNormal', 'Normal / temperate'), value: 'normal' },
            { label: L('climateHot', 'Hot / humid'), value: 'hot' },
          ]}
        />
      </div>

      {result ? (
        <>
          <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <ResultCard label={L('outLiters', 'Daily water need')} value={`${fmtNum(result.ml / 1000, 2)} ${L('litersPerDay', 'liters/day')}`} highlight />
            <ResultCard label={L('outCups', 'In cups (250ml)')} value={`${fmtNum((result.ml / 1000) * 4, 1)} ${L('cupsUnit', 'cups')}`} />
            <ResultCard label={L('outOz', 'In ounces (US)')} value={`${fmtNum(result.ml * 0.0338140227, 1)} ${L('ozUnit', 'oz')}`} />
          </div>
          {/* 仪表盘:你的每日目标 vs 常规饮水指导区间 */}
          <GaugeChart
            title={L('gaugeTitle', 'Your Target vs Guidance')}
            value={result.ml / 1000}
            min={0}
            max={5}
            zones={[
              { upTo: 1.5, color: 'var(--chart-coral)', label: L('zoneLow', 'Below guidance') },
              { upTo: 2.6, color: 'var(--chart-teal)', label: L('zoneTypical', 'Typical adequate') },
              { upTo: 3.7, color: 'var(--chart-amber)', label: L('zoneActive', 'Active lifestyle') },
              { upTo: 5, color: 'var(--chart-coral)', label: L('zoneHigh', 'Above typical') },
            ]}
            formatValue={(n) => `${fmtNum(n, 2)} L`}
          />
          <ResultActions
            summary={summary}
            filename="water-intake-calculator-result.csv"
            downloadContent={csvContent}
            mime="text/csv;charset=utf-8;"
            copyLabel={C('copySummary', 'Copy Summary')}
          />
        </>
      ) : (
        <div role="status" aria-live="polite" className="rounded-lg border-2 border-dashed p-6 text-center text-sm" style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-subtle))' }}>
          {L('emptyState', 'Enter your weight, exercise, and climate to estimate your daily water needs')}
        </div>
      )}

      <CalculatorNote>
        {L('note', '💧 General guideline: ~35 ml per kg body weight, more with exercise or heat. Individual needs vary.')}
      </CalculatorNote>
    </div>
  )
}
