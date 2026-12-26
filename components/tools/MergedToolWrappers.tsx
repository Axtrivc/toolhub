'use client'

import { useState } from 'react'
import { SegmentedControl } from '@/components/calculator/SegmentedControl'
import { TextDiffClient } from '@/components/texttools/batch4TextTools'
import { LineDiffCheckerClient } from '@/components/tools/batch10Tools'
import { CronParserClient } from '@/components/calculators/CronParserClient'
import { CronGeneratorClient } from '@/components/tools/batch13Tools'
import { BaseConverterClient } from '@/components/tools/batch13Tools'
import { NumeralSystemConverterClient } from '@/components/converters/NumeralSystemConverterClient'
import { DateDifferenceClient } from '@/components/calculators/DateDifferenceClient'
import { AgeDifferenceCalculatorClient } from '@/components/calculators/batch8Calculators'
import { LlmCostCalculatorClient } from '@/components/tools/batch15Tools'
import { LlmApiCostClient } from '@/components/calculators/batch18Calculators'

/**
 * 合并页双模式包装器 —— 直接复用两个原有客户端组件(功能 100% 保留)。
 * 切换模式用 hidden 隐藏而非卸载,切换来回时各自输入与状态不丢失。
 */

export function TextDiffModesClient() {
  const [mode, setMode] = useState('word')
  return (
    <div className="space-y-5" data-dual-tool="text-diff">
      <div className="max-w-md">
        <span className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Diff mode</span>
        <SegmentedControl
          options={[{ label: 'Word', value: 'word' }, { label: 'Line', value: 'line' }]}
          value={mode}
          onChange={setMode}
          ariaLabel="Diff mode (Word or Line)"
          id="text-diff-mode"
        />
      </div>
      <div hidden={mode !== 'word'} data-mode-pane="word"><TextDiffClient /></div>
      <div hidden={mode !== 'line'} data-mode-pane="line"><LineDiffCheckerClient /></div>
    </div>
  )
}

export function CronParseBuildClient() {
  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-2" data-dual-tool="cron">
      <section id="cron-parse-pane" aria-label="Parse cron expression" className="space-y-4 rounded-xl border p-4" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-card))' }}>
        <h2 className="text-lg font-bold" style={{ color: 'rgb(var(--text))' }}>Parse</h2>
        <CronParserClient />
      </section>
      <section id="cron-build-pane" aria-label="Build cron expression" className="space-y-4 rounded-xl border p-4" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-card))' }}>
        <h2 className="text-lg font-bold" style={{ color: 'rgb(var(--text))' }}>Build</h2>
        <CronGeneratorClient />
      </section>
    </div>
  )
}

export function BaseConverterModesClient() {
  const [mode, setMode] = useState('any')
  return (
    <div className="space-y-5" data-dual-tool="base-converter">
      <div className="max-w-lg">
        <span className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Converter mode</span>
        <SegmentedControl
          options={[
            { label: 'Bases 2-36 (fractions)', value: 'any' },
            { label: 'Exact BigInt (BIN/OCT/DEC/HEX)', value: 'bigint' },
          ]}
          value={mode}
          onChange={setMode}
          ariaLabel="Base converter mode"
          id="base-converter-mode"
        />
      </div>
      <div hidden={mode !== 'any'} data-mode-pane="any-base"><BaseConverterClient /></div>
      <div hidden={mode !== 'bigint'} data-mode-pane="bigint"><NumeralSystemConverterClient /></div>
    </div>
  )
}

export function DateAgeDiffModesClient() {
  const [mode, setMode] = useState('date')
  return (
    <div className="space-y-5" data-dual-tool="date-age-diff">
      <div className="max-w-md">
        <span className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Calculation mode</span>
        <SegmentedControl
          options={[{ label: 'Date difference', value: 'date' }, { label: 'Age difference', value: 'age' }]}
          value={mode}
          onChange={setMode}
          ariaLabel="Date or age difference mode"
          id="date-age-diff-mode"
        />
      </div>
      <div hidden={mode !== 'date'} data-mode-pane="date-diff"><DateDifferenceClient /></div>
      <div hidden={mode !== 'age'} data-mode-pane="age-diff"><AgeDifferenceCalculatorClient /></div>
    </div>
  )
}

export function LlmCostModesClient() {
  const [mode, setMode] = useState('daily')
  return (
    <div className="space-y-5" data-dual-tool="llm-cost">
      <div className="max-w-md">
        <span className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>Billing input mode</span>
        <SegmentedControl
          options={[
            { label: 'Per request / day', value: 'daily' },
            { label: 'Monthly tokens', value: 'monthly' },
          ]}
          value={mode}
          onChange={setMode}
          ariaLabel="Billing input mode (per day or monthly)"
          id="llm-cost-billing-mode"
        />
      </div>
      <div hidden={mode !== 'daily'} data-mode-pane="per-day"><LlmCostCalculatorClient /></div>
      <div hidden={mode !== 'monthly'} data-mode-pane="per-month"><LlmApiCostClient /></div>
    </div>
  )
}
