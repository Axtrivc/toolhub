'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { RobotsTxtGeneratorL10n } from '@/lib/i18n/tools-l10n/robots-txt-generator'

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
    mkRule('*', '/', '/admin/'),
  ])

  const applyPreset = (p: string) => {
    setPreset(p)
    if (p === 'allowAll') setRules([mkRule('*', '/', '')])
    else if (p === 'blockAll') setRules([mkRule('*', '', '/')])
    else if (p === 'blockAi') {
      // 全站常规抓取 + 逐一封禁 AI 训练爬虫(训练数据采集,不影响搜索)
      setRules([
        mkRule('*', '/', '/admin/'),
        ...AI_CRAWLER_BOTS.map((b) => mkRule(b, '', '/')),
      ])
    } else if (p === 'searchNotAi') {
      // 「允许搜索索引,屏蔽 AI 训练」:Googlebot/Bing 等正常收录,
      // Google-Extended 只挡 Gemini 训练不挡搜索,其余 AI 爬虫全封
      setRules([
        mkRule('*', '/', ''),
        ...AI_CRAWLER_BOTS.map((b) => mkRule(b, '', '/')),
      ])
    } else setRules([mkRule('*', '/', '/admin/')])
  }

  const output = useMemo(() => {
    // 清洗换行:防止规则/URL 里混入的换行符把单条指令拆成多行,破坏 robots.txt 结构
    const clean = (s: string) => s.replace(/[\r\n]+/g, ' ').trim()
    const blocks = rules
      .map((r) => {
        const agent = clean(r.agent)
        const disallow = clean(r.disallow)
        const allow = clean(r.allow)
        const lines = [`User-agent: ${agent}`]
        if (disallow) lines.push(`Disallow: ${disallow}`)
        if (allow && allow !== '/') lines.push(`Allow: ${allow}`)
        else if (allow === '/' && disallow === '/') lines.push('Allow: /')
        return lines.join('\n')
      })
      .join('\n\n')
    const parts = [blocks]
    // Crawl-delay 只接受非负整秒:乱码/负数/纯 0 不写进产物(静默丢弃该行,
    // 预览即时可见),避免生成带非法指令的 robots.txt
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
          ['blockAi', L('presetBlockAi', 'Block AI crawlers')],
          ['searchNotAi', L('presetSearchNotAi', 'Allow search, block AI training')],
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

      {/* 规则编辑 */}
      <div className="space-y-3">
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
                // A-5 焦点流:删除规则后焦点落到相邻规则的首个输入框,避免丢到 body
                const idx = rules.findIndex((x) => x.id === r.id)
                const neighbor = rules[idx + 1] ?? rules[idx - 1]
                setRules(rules.filter((x) => x.id !== r.id))
                if (neighbor) requestAnimationFrame(() => document.getElementById(`rt-agent-${neighbor.id}`)?.focus())
              }}
              aria-label={L('removeRule', 'Remove rule')}
              className="rounded-lg px-3 text-sm text-muted-ink hover:text-red-500 dark:text-muted-ink" disabled={rules.length <= 1}>
              ✕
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
          {/* 只读预览标题(非表单控件标签):不能用 <label>,它没有可关联的控件 */}
          <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('outputLabel', 'robots.txt')}</span>
          <CopyButton value={output} />
        </div>
        <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-sm whitespace-pre-wrap" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{output}</pre>
      </div>
      <ResultActions summary={output} filename="robots.txt" downloadContent={output} mime="text/plain;charset=utf-8;" />
      <CalculatorNote>{L('note', '🤖 Place this file at your domain root (example.com/robots.txt). Google ignores Crawl-delay; Bing and Yandex honor it. The AI presets block the 2026 training crawlers (GPTBot, ClaudeBot, PerplexityBot, Bytespider, Google-Extended, Applebot-Extended, Cohere-ai, Amazonbot) — operators currently honor robots.txt. Google-Extended blocks Gemini training without affecting Google Search.')}</CalculatorNote>
    </div>
  )
}
