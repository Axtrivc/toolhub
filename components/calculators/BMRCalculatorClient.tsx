'use client'

import { useState, useMemo, useCallback } from 'react'
import { CalculatorField, CalculatorSliderField, ResultCard, CalculatorNote } from '@/components/calculator/CalculatorField'
import { GaugeChart } from '@/components/charts/GaugeChart'
import { LoadSampleButton } from '@/components/LoadSampleButton'
import { ResultActions } from '@/components/ResultActions'
import { fmtNum } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { Unit, convertUnitFields, LB_PER_KG, CM_PER_IN, parseField, csvEscape, UnitToggle, CalcSelect } from './batch3Calculators.shared'
import { makeRegistryTui, tuiCalc } from '@/lib/i18n/tool-l10n-core'
import { bmrCalculatorL10n } from '@/lib/i18n/tools-l10n/bmr-calculator'

const tui = makeRegistryTui({ 'bmr-calculator': bmrCalculatorL10n })

/**
 * BMR Calculator —— 基础代谢率(Mifflin-St Jeor)+ BMI
 * 英制输入换算成 kg/cm 后计算,公式不变。
 */
export function BMRCalculatorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('bmr-calculator', locale, key, fb)
  const C = (key: string, fb: string) => tuiCalc(key, locale, fb)

  const [unit, setUnit] = useState<Unit>('metric')
  const [gender, setGender] = useState<'male' | 'female'>('male')
  const [age, setAge] = useState('30')
  const [weight, setWeight] = useState('70') // metric: kg / imperial: lb
  const [height, setHeight] = useState('175') // metric: cm
  const [heightFt, setHeightFt] = useState('') // imperial: ft + in 双输入框
  const [heightIn, setHeightIn] = useState('')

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
    setGender('male'); setAge('30'); setWeight('70'); setHeight('175'); setHeightFt(''); setHeightIn('')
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
    const bmi = w / Math.pow(h / 100, 2)
    if (!isFinite(bmr) || !isFinite(bmi)) return null
    return { bmr, bmi }
  }, [unit, weight, height, heightFt, heightIn, age, gender])

  const sexLabel = gender === 'male' ? L('optMale', 'Male') : L('optFemale', 'Female')
  const wUnit = unit === 'metric' ? 'kg' : 'lb'
  const hDisplay = unit === 'metric' ? `${height} cm` : `${heightFt} ft ${heightIn} in`

  const summary = useMemo(() => {
    if (!result) return L('emptyState', 'Enter your gender, age, weight, and height to calculate your BMR')
    return [
      C('summaryTitle', 'Calculation Summary'),
      C('inputsLabel', 'Inputs:'),
      `  ${L('gender', 'Gender')}: ${sexLabel}`,
      `  ${L('age', 'Age')}: ${age} ${L('yrsSuffix', 'years')}`,
      `  ${L('weight', 'Weight')}: ${weight} ${wUnit}`,
      `  ${L('height', 'Height')}: ${hDisplay}`,
      C('resultsLabel', 'Results:'),
      `  ${L('outBmr', 'Your BMR')}: ${fmtNum(result.bmr, 0)} ${L('caloriesPerDay', 'calories/day')}`,
      `  ${L('outBmi', 'Your BMI')}: ${fmtNum(result.bmi, 1)}`,
    ].join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, unit, weight, height, heightFt, heightIn, age, gender, locale])

  const csvContent = useMemo(() => {
    if (!result) return summary
    const rows: string[][] = [
      [C('csvField', 'Field'), C('csvType', 'Type'), C('csvValue', 'Value')],
      [L('gender', 'Gender'), C('csvInput', 'Input'), sexLabel],
      [L('age', 'Age'), C('csvInput', 'Input'), `${age} ${L('yrsSuffix', 'years')}`],
      [L('weight', 'Weight'), C('csvInput', 'Input'), `${weight} ${wUnit}`],
      [L('height', 'Height'), C('csvInput', 'Input'), hDisplay],
      [L('outBmr', 'Your BMR'), C('csvResult', 'Result'), `${fmtNum(result.bmr, 0)} ${L('caloriesPerDay', 'calories/day')}`],
      [L('outBmi', 'Your BMI'), C('csvResult', 'Result'), fmtNum(result.bmi, 1)],
    ]
    return '\uFEFF' + rows.map((r) => r.map(csvEscape).join(',')).join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary, result, unit, weight, height, heightFt, heightIn, age, gender, locale])

  return (
    <div className="space-y-6">
      <UnitToggle unit={unit} onSwitch={switchUnit} L={L} />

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
      </div>

      {result ? (
        <>
          <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ResultCard label={L('outBmr', 'Your BMR')} value={`${fmtNum(result.bmr, 0)} ${L('caloriesPerDay', 'calories/day')}`} highlight sublabel={L('subMifflin', 'Mifflin-St Jeor')} />
            <ResultCard label={L('outBmi', 'Your BMI')} value={fmtNum(result.bmi, 1)} />
          </div>
          {/* BMI 分类仪表(与 BMICalculatorClient 同族 6 档) */}
          <GaugeChart
            title={L('gaugeTitle', 'BMI Category')}
            value={result.bmi}
            min={12}
            max={42}
            zones={[
              { upTo: 18.5, color: 'var(--chart-coral)', label: L('zoneUnder', 'Underweight') },
              { upTo: 25, color: 'var(--chart-teal)', label: L('zoneHealthy', 'Healthy') },
              { upTo: 30, color: 'var(--chart-amber)', label: L('zoneOver', 'Overweight') },
              { upTo: 35, color: 'var(--chart-coral)', label: L('zoneObese1', 'Obese I') },
              { upTo: 40, color: 'var(--chart-ink)', label: L('zoneObese2', 'Obese II') },
              { upTo: 42, color: 'var(--chart-rust)', label: L('zoneObese3', 'Obese III') },
            ]}
            formatValue={(n) => fmtNum(n, 1)}
          />
          <ResultActions
            summary={summary}
            filename="bmr-calculator-result.csv"
            downloadContent={csvContent}
            mime="text/csv;charset=utf-8;"
            copyLabel={C('copySummary', 'Copy Summary')}
          />
        </>
      ) : (
        <div role="status" aria-live="polite" className="rounded-lg border-2 border-dashed p-6 text-center text-sm" style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-subtle))' }}>
          {L('emptyState', 'Enter your gender, age, weight, and height to calculate your BMR')}
        </div>
      )}

      <CalculatorNote>
        {L('note', '⚛️ BMR = Basal Metabolic Rate. The minimum energy your body needs at complete rest.')}
      </CalculatorNote>
    </div>
  )
}
