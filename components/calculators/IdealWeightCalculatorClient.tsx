'use client'

import { useState, useMemo, useCallback } from 'react'
import { CalculatorField, ResultCard, CalculatorNote } from '@/components/calculator/CalculatorField'
import { GaugeChart } from '@/components/charts/GaugeChart'
import { LoadSampleButton } from '@/components/LoadSampleButton'
import { ResultActions } from '@/components/ResultActions'
import { fmtNum } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { Unit, LB_PER_KG, convertHeightFields, CM_PER_IN, parseField, csvEscape, UnitToggle, CalcSelect } from './batch3Calculators.shared'
import { makeRegistryTui, tuiCalc } from '@/lib/i18n/tool-l10n-core'
import { idealWeightCalculatorL10n } from '@/lib/i18n/tools-l10n/ideal-weight-calculator'

const tui = makeRegistryTui({ 'ideal-weight-calculator': idealWeightCalculatorL10n })

/**
 * Ideal Weight Calculator —— Devine / Robinson / Hamwi + BMI 健康区间
 * 公式按「身高超过 5 英尺的英寸数」线性外推(输出 kg);英制 ft/in 输入最自然。
 * 输出体重跟随所选单位制(kg / lb,1lb=0.45359237kg)。
 */
export function IdealWeightCalculatorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('ideal-weight-calculator', locale, key, fb)
  const C = (key: string, fb: string) => tuiCalc(key, locale, fb)

  const [unit, setUnit] = useState<Unit>('metric')
  const [gender, setGender] = useState<'male' | 'female'>('male')
  const [height, setHeight] = useState('175') // metric: cm
  const [heightFt, setHeightFt] = useState('') // imperial: ft + in 双输入框
  const [heightIn, setHeightIn] = useState('')

  const switchUnit = (u: Unit) => {
    if (u === unit) return
    const next = convertHeightFields(u, height, heightFt, heightIn)
    setHeight(next.height)
    setHeightFt(next.heightFt)
    setHeightIn(next.heightIn)
    setUnit(u)
  }

  const handleLoadSample = useCallback(() => {
    setUnit('metric')
    setGender('male'); setHeight('175'); setHeightFt(''); setHeightIn('')
  }, [])

  const result = useMemo(() => {
    // B1:身高解析同 calorie/bmr —— parseField 与旧 Number() 同义且容忍带格式数字
    const totalIn = unit === 'metric' ? parseField(height) / CM_PER_IN : parseField(heightFt) * 12 + parseField(heightIn)
    if (!isFinite(totalIn) || totalIn <= 0) return null
    // 身高换算成英寸、减去 5 英尺(60 英寸)。低于 5 英尺时为负值,直接代入公式
    // (Devine 1974 原式:50 + 2.3 × 每超 1 英寸;不足部分线性递减,不钳制为 0)
    const inchesOver5ft = totalIn - 60
    const isMale = gender === 'male'
    // 三个经典公式(输出 kg)
    const devine = isMale ? 50 + 2.3 * inchesOver5ft : 45.5 + 2.3 * inchesOver5ft
    const robinson = isMale ? 52 + 1.9 * inchesOver5ft : 49 + 1.7 * inchesOver5ft
    const hamwi = isMale ? 48 + 2.7 * inchesOver5ft : 45.5 + 2.2 * inchesOver5ft
    const m = (totalIn * CM_PER_IN) / 100
    const low = 18.5 * m * m
    const high = 24.9 * m * m
    if (![devine, robinson, hamwi, low, high].every(isFinite)) return null
    return { devine, robinson, hamwi, low, high }
  }, [unit, height, heightFt, heightIn, gender])

  const sexLabel = gender === 'male' ? L('optMale', 'Male') : L('optFemale', 'Female')
  const wUnit = unit === 'metric' ? 'kg' : 'lb'
  const hDisplay = unit === 'metric' ? `${height} cm` : `${heightFt} ft ${heightIn} in`
  // 体重类结果跟随单位制:metric 显示 kg,imperial 换算成 lb
  const w = (kg: number) => (unit === 'metric' ? kg : kg / LB_PER_KG)

  const summary = useMemo(() => {
    if (!result) return L('emptyState', 'Enter your gender and height to see your ideal weight estimates')
    return [
      C('summaryTitle', 'Calculation Summary'),
      C('inputsLabel', 'Inputs:'),
      `  ${L('gender', 'Gender')}: ${sexLabel}`,
      `  ${L('height', 'Height')}: ${hDisplay}`,
      C('resultsLabel', 'Results:'),
      `  ${L('outDevine', 'Devine formula')}: ${fmtNum(w(result.devine), 1)} ${wUnit}`,
      `  ${L('outRobinson', 'Robinson formula')}: ${fmtNum(w(result.robinson), 1)} ${wUnit}`,
      `  ${L('outHamwi', 'Hamwi formula')}: ${fmtNum(w(result.hamwi), 1)} ${wUnit}`,
      `  ${L('outBmi', 'Healthy BMI range (18.5-24.9)')}: ${fmtNum(w(result.low), 1)} – ${fmtNum(w(result.high), 1)} ${wUnit}`,
    ].join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, unit, height, heightFt, heightIn, gender, locale])

  const csvContent = useMemo(() => {
    if (!result) return summary
    const rows: string[][] = [
      [C('csvField', 'Field'), C('csvType', 'Type'), C('csvValue', 'Value')],
      [L('gender', 'Gender'), C('csvInput', 'Input'), sexLabel],
      [L('height', 'Height'), C('csvInput', 'Input'), hDisplay],
      [L('outDevine', 'Devine formula'), C('csvResult', 'Result'), `${fmtNum(w(result.devine), 1)} ${wUnit}`],
      [L('outRobinson', 'Robinson formula'), C('csvResult', 'Result'), `${fmtNum(w(result.robinson), 1)} ${wUnit}`],
      [L('outHamwi', 'Hamwi formula'), C('csvResult', 'Result'), `${fmtNum(w(result.hamwi), 1)} ${wUnit}`],
      [L('outBmi', 'Healthy BMI range (18.5-24.9)'), C('csvResult', 'Result'), `${fmtNum(w(result.low), 1)} – ${fmtNum(w(result.high), 1)} ${wUnit}`],
    ]
    return '\uFEFF' + rows.map((r) => r.map(csvEscape).join(',')).join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary, result, unit, height, heightFt, heightIn, gender, locale])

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
        {unit === 'metric' ? (
          <CalculatorField id="height" label={L('height', 'Height')} value={height} onChange={setHeight} suffix="cm" placeholder="175" />
        ) : (
          <>
            <CalculatorField id="heightFt" label={L('heightFt', 'Height (ft)')} value={heightFt} onChange={setHeightFt} placeholder="5" />
            <CalculatorField id="heightIn" label={L('heightIn', 'Height (in)')} value={heightIn} onChange={setHeightIn} placeholder="9" />
          </>
        )}
      </div>

      {result ? (
        <>
          <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ResultCard label={L('outDevine', 'Devine formula')} value={`${fmtNum(w(result.devine), 1)} ${wUnit}`} highlight />
            <ResultCard label={L('outRobinson', 'Robinson formula')} value={`${fmtNum(w(result.robinson), 1)} ${wUnit}`} />
            <ResultCard label={L('outHamwi', 'Hamwi formula')} value={`${fmtNum(w(result.hamwi), 1)} ${wUnit}`} />
            <ResultCard label={L('outBmi', 'Healthy BMI range (18.5-24.9)')} value={`${fmtNum(w(result.low), 1)} – ${fmtNum(w(result.high), 1)} ${wUnit}`} />
          </div>
          {/* 仪表盘:Devine 理想体重指针 vs 随身高的 BMI 健康区间(显示单位跟随公英制) */}
          <GaugeChart
            title={L('gaugeTitle', 'Devine vs Healthy BMI Range')}
            value={w(result.devine)}
            min={0}
            max={w(result.high * 1.35)}
            zones={[
              { upTo: w(result.low), color: 'var(--chart-coral)', label: L('zoneUnder', 'Below healthy BMI') },
              { upTo: w(result.high), color: 'var(--chart-teal)', label: L('zoneHealthy', 'Healthy BMI range') },
              { upTo: w(result.high * 1.2), color: 'var(--chart-amber)', label: L('zoneOver', 'Overweight BMI') },
              { upTo: w(result.high * 1.35), color: 'var(--chart-ink)', label: L('zoneObese', 'Obese BMI') },
            ]}
            formatValue={(n) => `${fmtNum(n, 1)} ${wUnit}`}
          />
          <ResultActions
            summary={summary}
            filename="ideal-weight-calculator-result.csv"
            downloadContent={csvContent}
            mime="text/csv;charset=utf-8;"
            copyLabel={C('copySummary', 'Copy Summary')}
          />
        </>
      ) : (
        <div role="status" aria-live="polite" className="rounded-lg border-2 border-dashed p-6 text-center text-sm" style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-subtle))' }}>
          {L('emptyState', 'Enter your gender and height to see your ideal weight estimates')}
        </div>
      )}

      <CalculatorNote>
        {L('note', '⚖️ Ideal weight is a rough estimate. Muscle mass, body frame, and health matter more than any single number.')}
      </CalculatorNote>
    </div>
  )
}
