'use client'

import { useMemo, useState } from 'react'
import { CalculatorField, ResultCard, CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '@/components/ResultActions'
import { LoadSampleButton } from '@/components/LoadSampleButton'
import { useApp } from '@/components/providers/AppProviders'
import { fmtNum } from '@/lib/format'
import { calendarDaysBetween } from '@/lib/date-utils'
import { getCalculatorSample } from '@/lib/tool-samples'
import { makeRegistryTui, tuiCalc } from '@/lib/i18n/tool-l10n-core'
import { ageDifferenceCalculatorL10n } from '@/lib/i18n/tools-l10n/age-difference-calculator'

const tui = makeRegistryTui({ 'age-difference-calculator': ageDifferenceCalculatorL10n })

// ── 生活实用 ──

// 生日输入用原生 <input type="date">:makeCalculatorClient 工厂的输入类型只支持
// number/text(改 config 的 type 无法产出日期选择器),因此这里用自定义 client
// 手写同构 UI(Inputs + Load Sample + ResultCards + Copy Summary/CSV + Note)。
export function AgeDifferenceCalculatorClient() {
  const { locale } = useApp()
  const T = (key: string, fb: string) => tui('age-difference-calculator', locale, key, fb)
  const LC = (key: string, fb: string) => tuiCalc(key, locale, fb)

  const [values, setValues] = useState<Record<string, string>>(() => {
    // 示例注册表优先(与工厂 Load Sample 行为一致),否则用默认出生日期
    const sample = getCalculatorSample('age-difference-calculator')
    return {
      birth1: sample?.birth1 ?? '1990-06-15',
      birth2: sample?.birth2 ?? '1995-03-20',
    }
  })
  const sample = useMemo(() => getCalculatorSample('age-difference-calculator'), [])

  const results = useMemo(() => {
    // D1:原生 date 控件在输入中途值恒为空串,刚清空也是 ''——空值不做红字校验,
    // 给中性占位;只有非空值才解析计算,避免"选到一半就报错"
    if (!values.birth1 || !values.birth2) {
      return { diff: '—', days: '—' }
    }
    const d1 = new Date(values.birth1 ?? '')
    const d2 = new Date(values.birth2 ?? '')
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
      return { diff: `⚠️ ${T('errInvalidDate', 'Invalid date (use YYYY-MM-DD)')}`, days: '—' }
    }
    const [a, b] = d1 <= d2 ? [d1, d2] : [d2, d1]
    const totalDays = calendarDaysBetween(a, b)
    // 两步法:先按月数差锚定(日钳到月末),再用日历日差算余数天数。
    // 旧实现逐字段相减只借位一次,跨双月末边界会得到负天数
    // (2000-01-31 → 2024-03-01 曾显示 "-1 days"),与 AgeCalculatorClient 同源修复。
    const addMonthsClamped = (from: Date, n: number): Date => {
      const m = from.getMonth() + n
      const y = from.getFullYear() + Math.floor(m / 12)
      const mo = ((m % 12) + 12) % 12
      const lastDay = new Date(y, mo + 1, 0).getDate()
      return new Date(y, mo, Math.min(from.getDate(), lastDay))
    }
    const rawMonths =
      (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth())
    let anchor = addMonthsClamped(a, rawMonths)
    let months = rawMonths
    if (anchor > b) {
      months--
      anchor = addMonthsClamped(a, months)
    }
    const years = Math.floor(months / 12)
    const days = calendarDaysBetween(anchor, b)
    return {
      diff: T('ymdFormat', '{y} years, {m} months, {d} days')
        .replace('{y}', String(years))
        // months 是锚定后的总月数,展示须取 12 的余数(与 AgeCalculatorClient 展示一致)
        .replace('{m}', String(months % 12))
        .replace('{d}', String(days)),
      days: T('daysN', '{n} days').replace('{n}', fmtNum(totalDays, 0)),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, locale])

  // 与工厂一致的纯文本摘要 / CSV(输入 + 结果三列表格,UTF-8 BOM 供 Excel 识别)
  const summary = useMemo(() => {
    const inputLines = [
      `  ${T('in.birth1', 'Person 1 birth date')}: ${values.birth1 ?? ''}`,
      `  ${T('in.birth2', 'Person 2 birth date')}: ${values.birth2 ?? ''}`,
    ]
    const resultLines = [
      `  ${T('out.diff', 'Age difference')}: ${results.diff}`,
      `  ${T('out.days', 'Difference in days')}: ${results.days}`,
    ]
    return [
      LC('summaryTitle', 'Calculation Summary'),
      LC('inputsLabel', 'Inputs:'),
      ...inputLines,
      LC('resultsLabel', 'Results:'),
      ...resultLines,
    ].join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, results, locale])

  const csvContent = useMemo(() => {
    const rows: string[][] = [
      [LC('csvField', 'Field'), LC('csvType', 'Type'), LC('csvValue', 'Value')],
      [T('in.birth1', 'Person 1 birth date'), LC('csvInput', 'Input'), values.birth1 ?? ''],
      [T('in.birth2', 'Person 2 birth date'), LC('csvInput', 'Input'), values.birth2 ?? ''],
      [T('out.diff', 'Age difference'), LC('csvResult', 'Result'), results.diff],
      [T('out.days', 'Difference in days'), LC('csvResult', 'Result'), results.days],
    ]
    const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
    return '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\n')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, results, locale])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{LC('inputs', 'Inputs')}</span>
        <LoadSampleButton
          onLoad={() =>
            setValues({
              birth1: sample?.birth1 ?? '1990-06-15',
              birth2: sample?.birth2 ?? '1995-03-20',
            })
          }
        />
      </div>
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorField
          id="birth1"
          label={T('in.birth1', 'Person 1 birth date')}
          type="date"
          value={values.birth1 ?? ''}
          onChange={(v) => setValues((prev) => ({ ...prev, birth1: v }))}
        />
        <CalculatorField
          id="birth2"
          label={T('in.birth2', 'Person 2 birth date')}
          type="date"
          value={values.birth2 ?? ''}
          onChange={(v) => setValues((prev) => ({ ...prev, birth2: v }))}
        />
      </div>
      <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* 与工厂约定一致:"⚠️" 前缀 = 校验失败 → 错误态红色卡片(不用主色渐变、不做数字滚动) */}
        <ResultCard
          label={T('out.diff', 'Age difference')}
          value={results.diff}
          highlight={!results.diff.startsWith('⚠️') && results.diff !== '—'}
          error={results.diff.startsWith('⚠️')}
        />
        <ResultCard label={T('out.days', 'Difference in days')} value={results.days} />
      </div>
      <ResultActions
        summary={summary}
        filename="age-difference-calculator-result.csv"
        downloadContent={csvContent}
        mime="text/csv;charset=utf-8;"
        copyLabel={LC('copySummary', 'Copy Summary')}
      />
      <CalculatorNote>
        {T('note', '🎂 Calculates the gap between two birth dates, broken down into years, months, and days. Useful for relationships and family history.')}
      </CalculatorNote>
    </div>
  )
}
