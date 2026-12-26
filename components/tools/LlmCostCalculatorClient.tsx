'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote, CalculatorSliderField } from '../calculator/CalculatorField'
import { StackedCompareChart } from '@/components/charts/StackedCompareChart'
import { ResultActions } from '../ResultActions'
import { fmtNum, toNumStrict } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { MODEL_PRICES } from '@/lib/model-pricing'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { LlmCostCalculatorL10n } from '@/lib/i18n/tools-l10n/llm-cost-calculator'
import { CalculatorField } from '@/components/calculator/CalculatorField'

const tui = makeRegistryTui({ 'llm-cost-calculator': LlmCostCalculatorL10n })

// ── LLM API 成本计算器 ──
export function LlmCostCalculatorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('llm-cost-calculator', locale, key, fb)
  const [inputTokens, setInputTokens] = useState('2000')
  const [outputTokens, setOutputTokens] = useState('800')
  const [requestsPerDay, setRequestsPerDay] = useState('100')
  // Prompt Cache Hit Rate(0-100):Agent 高频场景下系统提示反复命中缓存,
  // 有效输入单价 = 输入价 × (1 - 缓存率) + 缓存价 × 缓存率
  const [cacheRate, setCacheRate] = useState('0')

  const stats = useMemo(() => {
    // B1 粘贴宽容:从文档复制的 "2,000" 一类数字直接可用(toNumStrict),
    // 非法输入仍显式 NaN → 走下方的无效提示,不静默归零
    const it = toNumStrict(inputTokens)
    const ot = toNumStrict(outputTokens)
    const rpd = toNumStrict(requestsPerDay)
    const cr = toNumStrict(cacheRate) / 100
    if (!Number.isFinite(it) || !Number.isFinite(ot) || !Number.isFinite(rpd) || it < 0 || ot < 0 || rpd < 0) return null
    const rate = Number.isFinite(cr) ? Math.min(Math.max(cr, 0), 1) : 0
    const rows = MODEL_PRICES.map((m) => {
      // 缓存价缺失的模型按无折扣(原输入价)参与混合
      const cachePrice = m.cacheInputPer1M ?? m.inputPer1M
      const effIn = m.inputPer1M * (1 - rate) + cachePrice * rate
      const perReq = (it / 1e6) * effIn + (ot / 1e6) * m.outputPer1M
      return { m, effIn, perReq, perDay: perReq * rpd, perMonth: perReq * rpd * 30.44 }
    }).sort((a, b) => a.perMonth - b.perMonth)
    return { rows, rate }
  }, [inputTokens, outputTokens, requestsPerDay, cacheRate])

  return (
    <div className="space-y-5">
      <p className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }} data-model-count={MODEL_PRICES.length}>
        {L('modelCountLine', 'Per-request, daily, and monthly API costs across {n} models').replace('{n}', String(MODEL_PRICES.length))}
      </p>
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2 lg:grid-cols-4" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorSliderField id="lc-in" label={L('inLabel', 'Input tokens / request')} value={inputTokens} onChange={setInputTokens} placeholder="2000" min={0} max={100000} step={500} />
        <CalculatorSliderField id="lc-out" label={L('outLabel', 'Output tokens / request')} value={outputTokens} onChange={setOutputTokens} placeholder="800" min={0} max={32000} step={100} />
        <CalculatorSliderField id="lc-rpd" label={L('rpdLabel', 'Requests per day')} value={requestsPerDay} onChange={setRequestsPerDay} placeholder="100" min={0} max={10000} step={10} />
        <CalculatorSliderField id="lc-cache" label={L('cacheLabel', 'Prompt cache hit rate')} value={cacheRate} onChange={setCacheRate} placeholder="0" min={0} max={100} step={5} suffix="%" />
      </div>

      {stats && (
        <StackedCompareChart
          title={L('chartTitle', 'Monthly cost by model')}
          rows={stats.rows.map(({ m, perMonth }, i) => ({
            label: m.label,
            segments: [{ label: i === 0 ? L('cheapest', 'cheapest') : L('costLabel', 'per month'), value: perMonth, color: i === 0 ? 'var(--chart-teal)' : 'var(--chart-coral)' }],
          }))}
          formatTotal={(n) => `$${n < 0.01 ? n.toExponential(1) : fmtNum(n, 2)}`}
        />
      )}
      {stats ? (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))' }}>
                {[L('thModel', 'Model'), L('thIn', 'In $/1M'), L('thOut', 'Out $/1M'), L('thPerReq', 'Per request'), L('thPerDay', 'Per day'), L('thPerMonth', 'Per month')].map((h, i) => (
                  <th key={h} scope="col" className={`border-b px-3 py-2 font-medium ${i === 0 ? 'text-left' : ''}`} style={{ borderColor: 'rgb(var(--border))', color: 'rgb(var(--text-muted))' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.rows.map(({ m, effIn, perReq, perDay, perMonth }, i) => (
                <tr key={m.id} className={`border-b last:border-b-0 ${i === 0 ? 'bg-green-50/60 dark:bg-green-950/20' : ''}`} style={{ borderColor: 'rgb(var(--border))' }}>
                  <td className="px-3 py-2 text-left font-medium" style={{ color: 'rgb(var(--text))' }}>
                    {m.label}
                    {i === 0 && <span className="ml-2 text-xs text-green-600 dark:text-green-400">{L('cheapest', 'cheapest')}</span>}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
                    ${fmtNum(m.inputPer1M, 2)}
                    {/* 缓存率 > 0 时追加混合后有效输入价,绿色箭头直观显示降幅 */}
                    {stats.rate > 0 && effIn < m.inputPer1M && (
                      <span className="ml-1 whitespace-nowrap text-green-600 dark:text-green-400">→ ${fmtNum(effIn, 2)}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>${fmtNum(m.outputPer1M, 2)}</td>
                  <td className="px-3 py-2 font-mono" style={{ color: 'rgb(var(--text))' }}>${perReq < 0.01 ? perReq.toExponential(1) : fmtNum(perReq, 4)}</td>
                  <td className="px-3 py-2 font-mono" style={{ color: 'rgb(var(--text))' }}>${fmtNum(perDay, 2)}</td>
                  <td className="px-3 py-2 font-mono font-semibold" style={{ color: 'rgb(var(--text))' }}>${fmtNum(perMonth, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>{L('invalid', 'Enter non-negative numbers in all fields')}</p>
      )}

      <ResultActions
        summary={stats ? stats.rows.map(({ m, perMonth }) => `${m.label}: $${fmtNum(perMonth, 2)}/mo`).join('\n') : ''}
        filename="llm-costs.csv"
        downloadContent={stats ? `Model,In $/1M,Eff In $/1M @ ${Math.round(stats.rate * 100)}% cache,Out $/1M,Per request,Per day,Per month\n` + stats.rows.map(({ m, effIn, perReq, perDay, perMonth }) => `${m.label},${m.inputPer1M},${effIn.toFixed(4)},${m.outputPer1M},${perReq.toFixed(6)},${perDay.toFixed(2)},${perMonth.toFixed(2)}`).join('\n') : ''}
        mime="text/csv;charset=utf-8;"
        copyLabel={L('copySummary', 'Copy Summary')}
      />
      <CalculatorNote>{L('note', '💰 Prices are uncached-input rates per 1M tokens (official provider price lists, checked 2026-12). The cache slider blends input price with each provider\'s cached-input rate — effective input = input × (1 − hit rate) + cache price × hit rate, the realistic bill for agent workloads with repeated system prompts. Batch/async APIs roughly halve output costs. Monthly assumes 30.44 days.')}</CalculatorNote>
    </div>
  )
}
