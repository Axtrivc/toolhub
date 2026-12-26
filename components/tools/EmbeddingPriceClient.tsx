'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote, CalculatorSliderField } from '../calculator/CalculatorField'
import { StackedCompareChart } from '@/components/charts/StackedCompareChart'
import { ResultActions } from '../ResultActions'
import { fmtUSD } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { EmbeddingPriceCalculatorL10n } from '@/lib/i18n/tools-l10n/embedding-price-calculator'
import { CalculatorField } from '@/components/calculator/CalculatorField'

const tui = makeRegistryTui({ 'embedding-price-calculator': EmbeddingPriceCalculatorL10n })

// ── Embedding 价格计算 ──
interface EmbedModel { id: string; label: string; dims: number; ctx: number; pricePer1M: number }

// 现役矩阵(官方定价页,核对 2026-12-11):OpenAI v3 两档 + Cohere Embed 5 Pro/Fast
// (默认 2048 维,Matryoshka 可截断,token 同价)+ Voyage 4 三档(默认 1024 维)
// + Gemini Embedding 2(默认 3072 维)。text-embedding-004 已下线,ada-002 为旧款不列入。
const EMBED_MODELS: EmbedModel[] = [
  { id: 'openai-3-small', label: 'OpenAI text-embedding-3-small', dims: 1536, ctx: 8191, pricePer1M: 0.02 },
  { id: 'openai-3-large', label: 'OpenAI text-embedding-3-large', dims: 3072, ctx: 8191, pricePer1M: 0.13 },
  { id: 'cohere-embed-5-pro', label: 'Cohere Embed 5 Pro', dims: 2048, ctx: 128000, pricePer1M: 0.12 },
  { id: 'cohere-embed-5-fast', label: 'Cohere Embed 5 Fast', dims: 2048, ctx: 128000, pricePer1M: 0.08 },
  { id: 'voyage-4-large', label: 'Voyage voyage-4-large', dims: 1024, ctx: 32000, pricePer1M: 0.12 },
  { id: 'voyage-4', label: 'Voyage voyage-4', dims: 1024, ctx: 32000, pricePer1M: 0.06 },
  { id: 'voyage-4-lite', label: 'Voyage voyage-4-lite', dims: 1024, ctx: 32000, pricePer1M: 0.02 },
  { id: 'gemini-embedding-2', label: 'Google gemini-embedding-2', dims: 3072, ctx: 8192, pricePer1M: 0.2 },
]

/** 向量库内存占用(float32 口径):dims × 4 bytes × 条数,自动换单位 */
function formatVectorStorage(docs: number, dims: number): string {
  const bytes = docs * dims * 4
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`
}

export function EmbeddingPriceClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('embedding-price-calculator', locale, key, fb)
  const [docs, setDocs] = useState('1000')
  const [avgTokens, setAvgTokens] = useState('500')
  const [runsPerMonth, setRunsPerMonth] = useState('1')

  const stats = useMemo(() => {
    const d = Number(docs)
    const t = Number(avgTokens)
    const r = Number(runsPerMonth)
    if (!Number.isFinite(d) || !Number.isFinite(t) || !Number.isFinite(r) || d < 0 || t < 0 || r < 0) return null
    const totalTokens = d * t
    const rows = EMBED_MODELS.map((m) => {
      const perRun = (totalTokens / 1e6) * m.pricePer1M
      return { m, perRun, monthly: perRun * r, storage: formatVectorStorage(d, m.dims) }
    }).sort((a, b) => a.monthly - b.monthly)
    return { rows }
  }, [docs, avgTokens, runsPerMonth])

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-3" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorSliderField id="ep-docs" label={L('docsLabel', 'Documents to embed')} value={docs} onChange={setDocs} placeholder="1000" min={0} max={100000} step={100} />
        <CalculatorSliderField id="ep-tokens" label={L('tokensLabel', 'Avg tokens per document')} value={avgTokens} onChange={setAvgTokens} placeholder="500" min={0} max={32000} step={100} />
        <CalculatorSliderField id="ep-runs" label={L('runsLabel', 'Re-embed runs per month')} value={runsPerMonth} onChange={setRunsPerMonth} placeholder="1" min={0} max={100} step={1} />
      </div>

      {stats && (
        <StackedCompareChart
          title={L('chartTitle', 'Monthly cost by model')}
          // 免费模型(Gemini,月费 0)也进图表:与下方表格的 cheapest 排名一致。
          // 旧版用 monthly > 0 过滤掉了免费行,图表把 OpenAI 3-small 标为
          // cheapest,与表格的 Gemini cheapest 自相矛盾。
          rows={stats.rows.map(({ m, monthly }, i) => ({
            label: i === 0 ? `${m.label} — ${L('cheapestLabel', 'cheapest')}` : m.label,
            segments: [{ label: i === 0 ? L('cheapestLabel', 'cheapest') : L('costLabel', 'per month'), value: monthly, color: i === 0 ? 'var(--chart-teal)' : 'var(--chart-coral)' }],
          }))}
          // 金额固定 2 位小数:旧版 <0.01 走 toExponential,免费行显示 $0.0e+0
          formatTotal={(n) => fmtUSD(n, 2)}
        />
      )}
      {stats ? (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-right text-sm">
            <thead>
              <tr style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
                {[L('thModel', 'Model'), L('thDims', 'Dims'), L('thCtx', 'Context'), L('thPer1M', '$/1M tokens'), L('thPerRun', 'Per run'), L('thMonthly', 'Per month'), L('thStorage', 'Vector storage (float32)')].map((h, i) => (
                  <th key={h} scope="col" className={`border-b px-3 py-2 font-medium ${i === 0 ? 'text-left' : ''}`} style={{ borderColor: 'rgb(var(--border))', color: 'rgb(var(--text-muted))' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.rows.map(({ m, perRun, monthly, storage }, i) => (
                <tr key={m.id} className={`border-b last:border-b-0 ${i === 0 ? 'bg-green-50/60 dark:bg-green-950/20' : ''}`} style={{ borderColor: 'rgb(var(--border))' }}>
                  <td className="px-3 py-2 text-left font-medium" style={{ color: 'rgb(var(--text))' }}>
                    {m.label}
                    {i === 0 && <span className="ml-2 text-xs text-green-600 dark:text-green-400">{L('cheapest', 'cheapest')}</span>}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>{m.dims.toLocaleString('en-US')}</td>
                  <td className="px-3 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>{m.ctx.toLocaleString('en-US')}</td>
                  <td className="px-3 py-2 font-mono text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>{fmtUSD(m.pricePer1M, 2)}</td>
                  {/* PER RUN:所有金额单元格统一固定 2 位小数,fmtUSD(0, 2) 即 $0.00,无需特判 */}
                  <td className="px-3 py-2 font-mono" style={{ color: 'rgb(var(--text))' }}>{fmtUSD(perRun, 2)}</td>
                  {/* 月费固定 2 位小数,与 $/1M、Per run 一致 */}
                  <td className="px-3 py-2 font-mono font-semibold" style={{ color: 'rgb(var(--text))' }}>{fmtUSD(monthly, 2)}</td>
                  <td className="px-3 py-2 font-mono text-xs whitespace-nowrap" style={{ color: 'rgb(var(--text-subtle))' }}>{storage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>{L('invalid', 'Enter non-negative numbers')}</p>
      )}
      <ResultActions
        summary={stats ? stats.rows.map(({ m, monthly }) => `${m.label}: ${fmtUSD(monthly, 2)}/mo`).join('\n') : ''}
        filename="embedding-costs.csv"
        downloadContent={stats ? 'Model,Dims,Context,$/1M,Per run,Per month,Vector storage (float32)\n' + stats.rows.map(({ m, perRun, monthly, storage }) => `${m.label},${m.dims},${m.ctx},${m.pricePer1M},${perRun.toFixed(6)},${monthly.toFixed(2)},${storage}`).join('\n') : ''}
        mime="text/csv;charset=utf-8;"
        copyLabel={L('copySummary', 'Copy Summary')}
      />
      <CalculatorNote>{L('note', '🧮 Prices checked 2026-12 (deprecated ada-002 removed); embedding input is cheap enough that most workloads cost cents — storage and retrieval usually dominate real RAG bills. The storage column estimates raw vector memory at float32 precision: dims × 4 bytes × documents (3072-dim vectors cost 4× the memory of 768-dim). Voyage 4 models include 200M free tokens per account.')}</CalculatorNote>
    </div>
  )
}
