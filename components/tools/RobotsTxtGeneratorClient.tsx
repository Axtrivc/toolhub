'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { RobotsTxtGeneratorL10n } from '@/lib/i18n/tools-l10n/robots-txt-generator'
import { CalculatorField } from '@/components/calculator/CalculatorField'

/** 仅 AI 训练数据采集爬虫:Block AI training 预设只拦这 7 个 */
const AI_TRAINING_BOTS = [
  'GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Bytespider', 'Meta-ExternalAgent',
] as const

/** AI 搜索/问答引用爬虫:Block AI training 明确放行,Block all AI 才拦截 */
const AI_SEARCH_BOTS = ['PerplexityBot', 'OAI-SearchBot', 'Claude-SearchBot'] as const

/** Block all AI 覆盖的全部 AI 相关爬虫(训练 + 搜索引用 + 其他常见 AI 爬虫) */
const ALL_AI_BOTS = [...new Set<string>([...AI_TRAINING_BOTS, ...AI_SEARCH_BOTS, 'Cohere-ai', 'Amazonbot'])]


const tui = makeRegistryTui({ 'robots-txt-generator': RobotsTxtGeneratorL10n })

// ── robots.txt 生成器 ──
// 行会中途删除/重排,必须用稳定唯一 id 作 React key(纯 index key 删行后焦点/内容错位)
interface RobotRule { id: number; agent: string; allow: string; disallow: string }

let nextRobotRuleId = 1

const mkRule = (agent: string, allow: string, disallow: string): RobotRule =>
  ({ id: nextRobotRuleId++, agent, allow, disallow })

/**
 * 2026 主流 AI 训练爬虫清单(GPTBot/ClaudeBot/PerplexityBot/Bytespider/
 * Google-Extended/Applebot-Extended/Cohere-ai/Amazonbot):两个 AI 相关预设共用,
 * 新爬虫上榜时只改这一处。
 */
const AI_CRAWLER_BOTS = ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Bytespider', 'Google-Extended', 'Applebot-Extended', 'Cohere-ai', 'Amazonbot']

export function RobotsTxtGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('robots-txt-generator', locale, key, fb)
  const [preset, setPreset] = useState('standard')
  const [sitemapUrl, setSitemapUrl] = useState('https://example.com/sitemap.xml')
  const [crawlDelay, setCrawlDelay] = useState('')
  const [rules, setRules] = useState<RobotRule[]>([
    mkRule('*', '', '/admin/'),
  ])

  const applyPreset = (p: string) => {
    setPreset(p)
    if (p === 'allowAll') setRules([mkRule('*', '/', '')])
    else if (p === 'blockAll') setRules([mkRule('*', '', '/')])
    else if (p === 'blockAi') {
      // Block AI training:只拦 7 个训练爬虫,并显式放行 PerplexityBot / OAI-SearchBot / Claude-SearchBot;
      // 不生成任何 User-agent: * 规则块(更不会有空块)。
      setRules([
        ...AI_TRAINING_BOTS.map((b) => mkRule(b, '', '/')),
        ...AI_SEARCH_BOTS.map((b) => mkRule(b, '/', '')),
      ])
    } else if (p === 'blockAllAi') {
      // Block all AI:训练爬虫 + 搜索/引用 AI 爬虫全部 Disallow: /
      setRules(ALL_AI_BOTS.map((b) => mkRule(b, '', '/')))
    } else setRules([mkRule('*', '', '/admin/')])
  }

  const output = useMemo(() => {
    const clean = (s: string) => s.replace(/[\r\n]+/g, ' ').trim()
    const blocks = rules
      .map((r) => {
        const agent = clean(r.agent)
        const disallow = clean(r.disallow)
        const allow = clean(r.allow)
        // 空 User-agent(或既无 Disallow 也无 Allow 的空规则行)不输出,杜绝空的 User-agent: * 块
        if (!agent || (!disallow && !allow)) return null
        const lines = [`User-agent: ${agent}`]
        if (disallow) lines.push(`Disallow: ${disallow}`)
        if (allow) lines.push(`Allow: ${allow}`)
        return lines.join('\n')
      })
      .filter((b): b is string => b !== null)
      .join('\n\n')
    const parts = [blocks]
    const delay = Math.floor(Number(clean(crawlDelay)))
    if (Number.isFinite(delay) && delay > 0) parts.push(`Crawl-delay: ${delay}`)
    if (clean(sitemapUrl)) parts.push(`Sitemap: ${clean(sitemapUrl)}`)
    return parts.filter(Boolean).join('\n\n')
  }, [rules, crawlDelay, sitemapUrl])

  const inpCls =
    'w-full rounded-lg border p-3 shadow-sm outline-none transition focus:ring-2'

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {([
          ['standard', L('presetStandard', 'Standard site')],
          ['allowAll', L('presetAllowAll', 'Allow everything')],
          ['blockAll', L('presetBlockAll', 'Block everything')],
          ['blockAi', L('presetBlockAi', 'Block AI training')],
          ['blockAllAi', L('presetBlockAllAi', 'Block all AI')],
        ] as const).map(([key, label]) => (
          <button
            key={key} type="button" onClick={() => applyPreset(key)}
            aria-pressed={preset === key}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              preset === key ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300' : ''
            }`}
            style={preset === key ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <div>
          <label htmlFor="rt-sitemap" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('sitemapLabel', 'Sitemap URL (optional)')}</label>
          <input id="rt-sitemap" type="url" value={sitemapUrl} onChange={(e) => setSitemapUrl(e.target.value)}
            placeholder="https://example.com/sitemap.xml" className={inpCls}
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
        </div>
        <div>
          <label htmlFor="rt-delay" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('delayLabel', 'Crawl-delay in seconds (optional)')}</label>
          <input id="rt-delay" type="number" min="0" step="1" autoComplete="off" value={crawlDelay}
            onChange={(e) => setCrawlDelay(e.target.value)} placeholder="10" className={inpCls}
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
        </div>
      </div>

      {/* 规则编辑:桌面端列标题与下方输入列 1:1 对齐 */}
      <div className="space-y-2">
        <div
          className="hidden grid-cols-[1fr_1fr_1fr_auto] gap-3 px-3 text-xs font-semibold uppercase tracking-wide sm:grid"
          style={{ color: 'rgb(var(--text-muted))' }}
        >
          <span>{L('agentLabel', 'User-agent')}</span>
          <span>{L('disallowHeader', 'Disallow path')}</span>
          <span>{L('allowHeader', 'Allow path')}</span>
          <span>{L('actionsHeader', 'Actions')}</span>
        </div>
        {rules.map((r) => (
          <div key={r.id} className="grid grid-cols-1 gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_1fr_auto]" style={{ borderColor: 'rgb(var(--border))' }}>
            <input id={`rt-agent-${r.id}`} aria-label={L('agentLabel', 'User-agent')} value={r.agent}
              onChange={(e) => setRules(rules.map((x) => (x.id === r.id ? { ...x, agent: e.target.value } : x)))}
              placeholder="User-agent (*)" className={inpCls}
              style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
            <input aria-label={L('disallowLabel', 'Disallow paths')} value={r.disallow}
              onChange={(e) => setRules(rules.map((x) => (x.id === r.id ? { ...x, disallow: e.target.value } : x)))}
              placeholder="/private/" className={inpCls}
              style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
            <input aria-label={L('allowLabel', 'Allow paths')} value={r.allow}
              onChange={(e) => setRules(rules.map((x) => (x.id === r.id ? { ...x, allow: e.target.value } : x)))}
              placeholder="/" className={inpCls}
              style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
            <button type="button"
              onClick={() => {
                const idx = rules.findIndex((x) => x.id === r.id)
                const neighbor = rules[idx + 1] ?? rules[idx - 1]
                setRules(rules.filter((x) => x.id !== r.id))
                if (neighbor) requestAnimationFrame(() => document.getElementById(`rt-agent-${neighbor.id}`)?.focus())
              }}
              aria-label={L('removeRule', 'Remove rule')}
              className="inline-flex items-center justify-center rounded-lg px-3 text-sm text-slate-400 hover:text-red-500 disabled:opacity-40 dark:text-slate-500" disabled={rules.length <= 1}>
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setRules([...rules, mkRule('*', '', '')])}
          className="text-sm font-medium text-brand-600 hover:underline dark:text-blue-400">
          + {L('addRule', 'Add rule')}
        </button>
      </div>

      {/* 输出预览 */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('outputLabel', 'robots.txt')}</span>
          <CopyButton value={output} />
        </div>
        <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-sm whitespace-pre-wrap" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{output}</pre>
      </div>
      <ResultActions summary={output} filename="robots.txt" downloadContent={output} mime="text/plain;charset=utf-8;" />
      <CalculatorNote>{L('note', '🤖 Place this file at your domain root (example.com/robots.txt). "Block AI training" blocks only GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, Bytespider, and Meta-ExternalAgent while explicitly allowing PerplexityBot, OAI-SearchBot, and Claude-SearchBot so AI search citations still work. "Block all AI" blocks training and AI search bots alike. Empty rule rows are never emitted as empty User-agent: * blocks.')}</CalculatorNote>
    </div>
  )
}
