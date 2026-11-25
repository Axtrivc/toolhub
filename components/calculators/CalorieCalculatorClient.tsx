'use client'

import { useState, useMemo, useCallback } from 'react'
import { CalculatorField, CalculatorSliderField, ResultCard, CalculatorNote } from '@/components/calculator/CalculatorField'
import { PresetChips } from '@/components/calculator/PresetChips'
import { GaugeChart } from '@/components/charts/GaugeChart'
import { LoadSampleButton } from '@/components/LoadSampleButton'
import { ResultActions } from '@/components/ResultActions'
import { fmtNum } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { Unit, convertUnitFields, LB_PER_KG, CM_PER_IN, parseField, csvEscape, UnitToggle, CalcSelect } from './batch3Calculators.shared'
import { makeRegistryTui, tuiCalc } from '@/lib/i18n/tool-l10n-core'
import { calorieCalculatorL10n } from '@/lib/i18n/tools-l10n/calorie-calculator'

const tui = makeRegistryTui({ 'calorie-calculator': calorieCalculatorL10n })

const CALORIE_ACTIVITY = [
  { key: '1.2', label: 'Sedentary (little exercise)' },
  { key: '1.375', label: 'Light (1-3 days/week)' },
  { key: '1.55', label: 'Moderate (3-5 days/week)' },
  { key: '1.725', label: 'Active (6-7 days/week)' },
  { key: '1.9', label: 'Very active (physical job)' },
]

/**
 * Calorie Calculator —— BMR/TDEE 与增减重热量目标
 * Mifflin-St Jeor 公式(公制口径);英制输入换算成 kg/cm 后计算。
 */
export function CalorieCalculatorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('calorie-calculator', locale, key, fb)
  const C = (key: string, fb: string) => tuiCalc(key, locale, fb)

  const [unit, setUnit] = useState<Unit>('metric')
  const [gender, setGender] = useState<'male' | 'female'>('male')
  const [age, setAge] = useState('30')
  const [weight, setWeight] = useState('70') // metric: kg / imperial: lb
  const [height, setHeight] = useState('175') // metric: cm
  const [heightFt, setHeightFt] = useState('') // imperial: ft + in 双输入框
  const [heightIn, setHeightIn] = useState('')
  const [activity, setActivity] = useState('1.55')

  const switchUnit = (u: Unit) => {
    if (u === unit) return
    const next = convertUnitFields(u, weight, height, heightFt, heightIn)
    setWeight(next.weight)
    setHeight(next.height)
    setHeightFt(next.heightFt)
    setHeightIn(next.heightIn)
    setUnit(u)
  }

  const handleLoadSample = useCallback(() => {
    setUnit('metric')
    setGender('male'); setAge('30'); setWeight('70'); setHeight('175'); setHeightFt(''); setHeightIn(''); setActivity('1.55')
  }, [])

  const result = useMemo(() => {
    // B1:parseField 与旧 Number() 逐点同义(空串=0、非法=NaN),并额外容忍 "$1,200"/"1 200" 式粘贴
    const w = unit === 'metric' ? parseField(weight) : parseField(weight) * LB_PER_KG
    const h = unit === 'metric' ? parseField(height) : (parseField(heightFt) * 12 + parseField(heightIn)) * CM_PER_IN
    const a = parseField(age)
    if (w <= 0 || h <= 0 || a <= 0 || !isFinite(w) || !isFinite(h) || !isFinite(a)) return null
    // Mifflin-St Jeor 公式
    const bmr = gender === 'male'
      ? 10 * w + 6.25 * h - 5 * a + 5
      : 10 * w + 6.25 * h - 5 * a - 161
    const tdee = bmr * Number(activity)
    if (!isFinite(tdee)) return null
    return { bmr, tdee }
  }, [unit, weight, height, heightFt, heightIn, age, gender, activity])

  const sexLabel = gender === 'male' ? L('optMale', 'Male') : L('optFemale', 'Female')
  const wUnit = unit === 'metric' ? 'kg' : 'lb'
  const hDisplay = unit === 'metric' ? `${height} cm` : `${heightFt} ft ${heightIn} in`
  const activityLabels: Record<string, string> = {
    '1.2': L('actSedentary', 'Sedentary (little exercise)'),
    '1.375': L('actLight', 'Light (1-3 days/week)'),
    '1.55': L('actModerate', 'Moderate (3-5 days/week)'),
    '1.725': L('actActive', 'Active (6-7 days/week)'),
    '1.9': L('actVery', 'Very active (physical job)'),
  }
  // 增减重速率副标签跟随单位制:0.25kg≈0.55lb、0.5kg≈1.1lb
  const subLose = unit === 'metric' ? L('subLose', '−0.25 kg/week') : L('subLoseLb', '−0.55 lb/week')
  const subGain = unit === 'metric' ? L('subGain', '+0.25 kg/week') : L('subGainLb', '+0.55 lb/week')
  const subLose500 = unit === 'metric' ? L('subLose500', '−0.5 kg/week') : L('subLose500Lb', '−1.1 lb/week')
  const subGain500 = unit === 'metric' ? L('subGain500', '+0.5 kg/week') : L('subGain500Lb', '+1.1 lb/week')

  const summary = useMemo(() => {
    if (!result) return L('emptyState', 'Enter your weight, height, age, and activity level to see your calorie targets')
    const cal = L('calPerDay', 'cal/day')
    return [
      C('summaryTitle', 'Calculation Summary'),
      C('inputsLabel', 'Inputs:'),
      `  ${L('gender', 'Gender')}: ${sexLabel}`,
      `  ${L('age', 'Age')}: ${age} ${L('yrsSuffix', 'years')}`,
      `  ${L('weight', 'Weight')}: ${weight} ${wUnit}`,
      `  ${L('height', 'Height')}: ${hDisplay}`,
      `  ${L('activity', 'Activity level')}: ${activityLabels[activity] ?? activity}`,
      C('resultsLabel', 'Results:'),
      `  ${L('outBmr', 'BMR (at rest)')}: ${fmtNum(result.bmr, 0)} ${cal}`,
      `  ${L('outTdee', 'Maintenance')}: ${fmtNum(result.tdee, 0)} ${cal}`,
      `  ${L('outLose', 'Mild weight loss')}: ${fmtNum(result.tdee - 250, 0)} ${cal}`,
      `  ${L('outGain', 'Mild weight gain')}: ${fmtNum(result.tdee + 250, 0)} ${cal}`,
      `  ${L('outLose500', 'Weight loss')}: ${fmtNum(result.tdee - 500, 0)} ${cal}`,
      `  ${L('outGain500', 'Weight gain')}: ${fmtNum(result.tdee + 500, 0)} ${cal}`,
    ].join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, unit, weight, height, heightFt, heightIn, age, gender, activity, locale])

  const csvContent = useMemo(() => {
    if (!result) return summary
    const cal = L('calPerDay', 'cal/day')
    const rows: string[][] = [
      [C('csvField', 'Field'), C('csvType', 'Type'), C('csvValue', 'Value')],
      [L('gender', 'Gender'), C('csvInput', 'Input'), sexLabel],
      [L('age', 'Age'), C('csvInput', 'Input'), `${age} ${L('yrsSuffix', 'years')}`],
      [L('weight', 'Weight'), C('csvInput', 'Input'), `${weight} ${wUnit}`],
      [L('height', 'Height'), C('csvInput', 'Input'), hDisplay],
      [L('activity', 'Activity level'), C('csvInput', 'Input'), activityLabels[activity] ?? activity],
      [L('outBmr', 'BMR (at rest)'), C('csvResult', 'Result'), `${fmtNum(result.bmr, 0)} ${cal}`],
      [L('outTdee', 'Maintenance'), C('csvResult', 'Result'), `${fmtNum(result.tdee, 0)} ${cal}`],
      [L('outLose', 'Mild weight loss'), C('csvResult', 'Result'), `${fmtNum(result.tdee - 250, 0)} ${cal}`],
      [L('outGain', 'Mild weight gain'), C('csvResult', 'Result'), `${fmtNum(result.tdee + 250, 0)} ${cal}`],
      [L('outLose500', 'Weight loss'), C('csvResult', 'Result'), `${fmtNum(result.tdee - 500, 0)} ${cal}`],
      [L('outGain500', 'Weight gain'), C('csvResult', 'Result'), `${fmtNum(result.tdee + 500, 0)} ${cal}`],
    ]
    return '\uFEFF' + rows.map((r) => r.map(csvEscape).join(',')).join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary, result, unit, weight, height, heightFt, heightIn, age, gender, activity, locale])

  return (
    <div className="space-y-6">
      <UnitToggle unit={unit} onSwitch={switchUnit} L={L} />

      {/* 真实世界场景预设:减脂/增肌典型画像,按当前单位制取对应数值。
          工具本身恒显示 ±250/±500 kcal 目标行,预设名与目标行呼应。 */}
      <PresetChips
        presets={
          unit === 'imperial'
            ? [
                { label: 'Mild Weight Loss (−250 kcal)', values: { gender: 'female', age: '32', weight: '150', heightFt: '5', heightIn: '5', activity: '1.375' } },
                { label: 'Active Muscle Gain (+350 kcal)', values: { gender: 'male', age: '28', weight: '172', heightFt: '5', heightIn: '10', activity: '1.725' } },
              ]
            : [
                { label: 'Mild Weight Loss (−250 kcal)', values: { gender: 'female', age: '32', weight: '68', height: '165', activity: '1.375' } },
                { label: 'Active Muscle Gain (+350 kcal)', values: { gender: 'male', age: '28', weight: '78', height: '178', activity: '1.725' } },
              ]
        }
        labelOf={(fb, i) => L(`preset.${i}`, fb)}
        onApply={(vals) => {
          if (vals.gender !== undefined) setGender(vals.gender as 'male' | 'female')
          if (vals.age !== undefined) setAge(vals.age)
          if (vals.weight !== undefined) setWeight(vals.weight)
          if (vals.height !== undefined) setHeight(vals.height)
          if (vals.heightFt !== undefined) setHeightFt(vals.heightFt)
          if (vals.heightIn !== undefined) setHeightIn(vals.heightIn)
          if (vals.activity !== undefined) setActivity(vals.activity)
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{C('inputs', 'Inputs')}</span>
        <LoadSampleButton onLoad={handleLoadSample} />
      </div>
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalcSelect
          id="gender"
          label={L('gender', 'Gender')}
          value={gender}
          onChange={(v) => setGender(v as 'male' | 'female')}
          options={[
            { label: L('optMale', 'Male'), value: 'male' },
            { label: L('optFemale', 'Female'), value: 'female' },
          ]}
        />
        <CalculatorSliderField id="age" label={L('age', 'Age')} value={age} onChange={setAge} suffix={L('yrsSuffix', 'years')} placeholder="30" min={18} max={80} step={1} />
        <CalculatorField id="weight" label={L('weight', 'Weight')} value={weight} onChange={setWeight} suffix={unit === 'metric' ? 'kg' : 'lb'} placeholder={unit === 'metric' ? '70' : '155'} />
        {unit === 'metric' ? (
          <CalculatorField id="height" label={L('height', 'Height')} value={height} onChange={setHeight} suffix="cm" placeholder="175" />
        ) : (
          <>
            <CalculatorField id="heightFt" label={L('heightFt', 'Height (ft)')} value={heightFt} onChange={setHeightFt} placeholder="5" />
            <CalculatorField id="heightIn" label={L('heightIn', 'Height (in)')} value={heightIn} onChange={setHeightIn} placeholder="11" />
          </>
        )}
        <CalcSelect
          id="activity"
          label={L('activity', 'Activity level')}
          value={activity}
          onChange={setActivity}
          options={CALORIE_ACTIVITY.map((a) => ({ label: activityLabels[a.key] ?? a.label, value: a.key }))}
        />
      </div>

      {result ? (
        <>
          <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ResultCard label={L('outBmr', 'BMR (at rest)')} value={`${fmtNum(result.bmr, 0)} ${L('calPerDay', 'cal/day')}`} sublabel={L('subMifflin', 'Mifflin-St Jeor')} />
            <ResultCard label={L('outTdee', 'Maintenance')} value={`${fmtNum(result.tdee, 0)} ${L('calPerDay', 'cal/day')}`} highlight sublabel={L('subTdee', 'To stay same weight')} />
            <ResultCard label={L('outLose', 'Mild weight loss')} value={`${fmtNum(result.tdee - 250, 0)} ${L('calPerDay', 'cal/day')}`} sublabel={subLose} />
            <ResultCard label={L('outGain', 'Mild weight gain')} value={`${fmtNum(result.tdee + 250, 0)} ${L('calPerDay', 'cal/day')}`} sublabel={subGain} />
            <ResultCard label={L('outLose500', 'Weight loss')} value={`${fmtNum(result.tdee - 500, 0)} ${L('calPerDay', 'cal/day')}`} sublabel={subLose500} />
            <ResultCard label={L('outGain500', 'Weight gain')} value={`${fmtNum(result.tdee + 500, 0)} ${L('calPerDay', 'cal/day')}`} sublabel={subGain500} />
          </div>
          {/* TDEE 仪表:落在「减脂→增肌」刻度带上的直观位置(600..4000 cal/day) */}
          <GaugeChart
            title={L('gaugeTitle', 'Maintenance vs Calorie Spectrum')}
            value={result.tdee}
            min={600}
            max={4000}
            zones={[
              { upTo: 1400, color: 'var(--chart-coral)', label: L('zoneLow', 'Deficit / low activity') },
              { upTo: 2200, color: 'var(--chart-teal)', label: L('zoneTypical', 'Typical maintenance') },
              { upTo: 3000, color: 'var(--chart-amber)', label: L('zoneActive', 'Active lifestyle') },
              { upTo: 4000, color: 'var(--chart-coral)', label: L('zoneAthlete', 'Athlete / heavy labor') },
            ]}
            formatValue={(n) => `${fmtNum(n, 0)} ${L('calPerDay', 'cal/day')}`}
          />
          <ResultActions
            summary={summary}
            filename="calorie-calculator-result.csv"
            downloadContent={csvContent}
            mime="text/csv;charset=utf-8;"
            copyLabel={C('copySummary', 'Copy Summary')}
          />
        </>
      ) : (
        <div role="status" aria-live="polite" className="rounded-lg border-2 border-dashed p-6 text-center text-sm" style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-subtle))' }}>
          {L('emptyState', 'Enter your weight, height, age, and activity level to see your calorie targets')}
        </div>
      )}

      <CalculatorNote>
        {L('note', '🔥 BMR = calories burned at complete rest. TDEE = total daily burn including activity. Eat less than TDEE to lose weight.')}
      </CalculatorNote>
    </div>
  )
}
