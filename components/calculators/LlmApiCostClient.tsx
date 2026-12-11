'use client'

import { useMemo, useState } from 'react'
import { CalculatorSliderField, CalculatorNote } from '@/components/calculator/CalculatorField'
import { PresetChips } from '@/components/calculator/PresetChips'
import { StackedCompareChart } from '@/components/charts/StackedCompareChart'
import { ResultActions } from '@/components/ResultActions'
import { fmtNum, toNumStrict } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { MODEL_PRICES } from '@/lib/model-pricing'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { llmApiCostCalculatorL10n } from '@/lib/i18n/tools-l10n/llm-api-cost-calculator'

const tui = makeRegistryTui({ 'llm-api-cost-calculator': llmApiCostCalculatorL10n })

// ───────────────────────────────────────────
// LLM API Cost Comparison 2026(月度账单横向对比)
// ───────────────────────────────────────────
export function LlmApiCostClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('llm-api-cost-calculator', locale, key, fb)
  const [inTokens, setInTokens] = useState('5000000')
  const [outTokens, setOutTokens] = useState('1000000')

  const LLM_PRESETS = [
    { label: 'Hobby App (5M in / 1M out)', values: { in: '5000000', out: '1000000' } },
    { label: 'Chatbot SaaS (20M / 5M)', values: { in: '20000000', out: '5000000' } },
    { label: 'Agent Pipeline (100M / 30M)', values: { in: '100000000', out: '30000000' } },
  ]

  const stats = useMemo(() => {
    const it = toNumStrict(inTokens)
    const ot = toNumStrict(outTokens)
    if (!Number.isFinite(it) || !Number.isFinite(ot) || it < 0 || ot < 0) return null
    const rows = MODEL_PRICES.map((m) => {
      const monthly = (it / 1e6) * m.inputPer1M + (ot / 1e6) * m.outputPer1M
      return { m, monthly }
    }).sort((a, b) => a.monthly - b.monthly)
    const cheapest = rows[0]?.monthly ?? 0
    const priciest = rows[rows.length - 1]?.monthly ?? 0
    return { rows, cheapest, priciest }
  }, [inTokens, outTokens])

  const fmtCost = (n: number) => (n < 0.01 && n > 0 ? `$${n.toExponential(1)}` : `$${fmtNum(n, 2)}`)

  const summary = useMemo(
    () =>
      stats
        ? [
            L('summaryTitle', 'LLM API Monthly Cost Comparison'),
            `  ${L('sIn', 'Monthly input tokens')}: ${inTokens}`,
            `  ${L('sOut', 'Monthly output tokens')}: ${outTokens}`,
            ...stats.rows.map(({ m, monthly }) => `  ${m.label}: ${fmtCost(monthly)}/mo`),
          ].join('\n')
        : '',
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stats, inTokens, outTokens, locale],
  )

  const csvContent = useMemo(
    () =>
      stats
        ? 'Model,In $/1M,Out $/1M,Monthly cost,Savings vs priciest\n' +
          stats.rows
            .map(({ m, monthly }) => `${m.label},${m.inputPer1M},${m.outputPer1M},${monthly.toFixed(2)},${(stats.priciest - monthly).toFixed(2)}`)
            .join('\n')
        : '',
    [stats],
  )

  return (
    <div className="space-y-5">
      <PresetChips
        presets={LLM_PRESETS}
        labelOf={(fb, i) => L(`preset.${i}`, fb)}
        onApply={(vals) => {
          if (vals.in !== undefined) setInTokens(vals.in)
          if (vals.out !== undefined) setOutTokens(vals.out)
        }}
      />

      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorSliderField
          id="lac-in"
          label={L('inLabel', 'Monthly prompt input tokens')}
          value={inTokens}
          onChange={setInTokens}
          placeholder="5000000"
          min={0}
          max={200000000}
          step={100000}
        />
        <CalculatorSliderField
          id="lac-out"
          label={L('outLabel', 'Monthly output tokens')}
          value={outTokens}
          onChange={setOutTokens}
          placeholder="1000000"
          min={0}
          max={50000000}
          step={10000}
        />
      </div>

      {stats ? (
        <>
          <StackedCompareChart
            title={L('chartTitle', 'Monthly bill by model')}
            rows={stats.rows.map(({ monthly }, i) => ({
              label: stats.rows[i].m.label,
              segments: [
                {
                  label: i === 0 ? L('cheapest', 'cheapest') : L('costLabel', 'per month'),
                  value: monthly,
                  color: i === 0 ? 'var(--chart-teal)' : 'var(--chart-coral)',
                },
              ],
            }))}
            formatTotal={fmtCost}
          />
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))' }}>
                  {[
                    L('thModel', 'Model'),
                    L('thIn', 'In $/1M'),
                    L('thOut', 'Out $/1M'),
                    L('thMonthly', 'Monthly bill'),
                    L('thVsCheapest', 'vs cheapest'),
                    L('thSavings', 'You save vs priciest'),
                  ].map((h, i) => (
                    <th key={h} scope="col" className={`border-b px-3 py-2 font-medium ${i === 0 ? 'text-left' : ''}`} style={{ borderColor: 'rgb(var(--border))', color: 'rgb(var(--text-muted))' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.rows.map(({ m, monthly }, i) => (
                  <tr
                    key={m.id}
                    className={`border-b last:border-b-0 ${i === 0 ? 'bg-green-50/60 dark:bg-green-950/20' : ''}`}
                    style={{ borderColor: 'rgb(var(--border))' }}
                  >
                    <td className="px-3 py-2 text-left font-medium" style={{ color: 'rgb(var(--text))' }}>
                      {m.label}
                      {i === 0 && <span className="ml-2 text-xs text-green-600 dark:text-green-400">{L('cheapest', 'cheapest')}</span>}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>${fmtNum(m.inputPer1M, 2)}</td>
                    <td className="px-3 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>${fmtNum(m.outputPer1M, 2)}</td>
                    <td className="px-3 py-2 font-mono font-semibold" style={{ color: 'rgb(var(--text))' }}>{fmtCost(monthly)}</td>
                    <td className="px-3 py-2 font-mono text-xs" style={{ color: monthly - stats.cheapest < 0.005 ? 'var(--positive-text)' : 'rgb(var(--text-subtle))' }}>
                      {monthly - stats.cheapest < 0.005 ? '—' : `+${fmtCost(monthly - stats.cheapest)}`}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs text-green-600 dark:text-green-400">
                      {stats.priciest - monthly < 0.005 ? '—' : fmtCost(stats.priciest - monthly)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>{L('invalid', 'Enter non-negative token volumes')}</p>
      )}

      <ResultActions
        summary={summary}
        filename="llm-api-cost-comparison.csv"
        downloadContent={csvContent}
        mime="text/csv;charset=utf-8;"
        copyLabel={L('copySummary', 'Copy Summary')}
      />
      <CalculatorNote>
        {L('note', '💸 Monthly bills assume uncached input rates per 1M tokens (official provider price lists, checked 2026-12). Cached prompts run 50-90% cheaper on input and batch APIs roughly halve output costs — real bills are usually lower than these worst-case numbers.')}
      </CalculatorNote>
    </div>
  )
}
