'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { CopyButton } from '@/components/CopyButton'
import { ResultActions } from '../ResultActions'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { emailExtractorL10n } from '@/lib/i18n/tools-l10n/email-extractor'
import { makeTextTool } from '@/components/tools/makeTextTool'

const tui = makeRegistryTui({ 'email-extractor': emailExtractorL10n })

// ── Email 提取器 ──
/** 公共邮箱域名(个人免费邮箱):勾选过滤后只留企业专有域名,便于 B2B 名单清洗 */
const PUBLIC_EMAIL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.fr', 'yahoo.de', 'yahoo.es', 'yahoo.co.uk', 'yahoo.co.jp',
  'hotmail.com', 'hotmail.fr', 'hotmail.de', 'hotmail.es', 'hotmail.co.uk', 'hotmail.it', 'outlook.com',
  'live.com', 'live.fr', 'live.de', 'msn.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com',
  'proton.me', 'protonmail.com', 'pm.me', 'gmx.de', 'gmx.net', 'web.de', 'mail.com', 'zoho.com',
  'qq.com', 'foxmail.com', 'vip.qq.com', '126.com', '163.com', 'sina.com', 'sohu.com', '139.com', '189.cn', 'aliyun.com',
  'mail.ru', 'yandex.ru', 'yandex.com', 'list.ru', 'bk.ru', 'inbox.ru',
])

/** 提取全部邮箱:句末尾句点剥除 + 不区分大小写去重(保持首次出现顺序与原大小写) */
function extractEmails(text: string): string[] {
  const matches = (text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []).map((m) => m.replace(/\.+$/, ''))
  const seen = new Set<string>()
  return matches.filter((e) => {
    const k = e.toLowerCase()
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

export function EmailExtractorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('email-extractor', locale, key, fb)
  // SSR/水合首帧恒英文默认示例;挂载后及 locale 切换时 pristine 输入替换为
  // 本地化示例(makeTextTool 同款机制),用户编辑过即永久失效
  const [text, setText] = useState('Contact us at hello@example.com or support@test.org for help.')
  const [format, setFormat] = useState<'newline' | 'comma'>('newline')
  const [filterPublic, setFilterPublic] = useState(false)
  const pristineRef = useRef(true)
  useEffect(() => {
    if (!pristineRef.current) return
    setText(tui('email-extractor', locale, 'defaultInput', 'Contact us at hello@example.com or support@test.org for help.'))
  }, [locale])

  const analysis = useMemo(() => {
    const all = extractEmails(text)
    const kept = filterPublic
      ? all.filter((e) => {
          const domain = e.split('@')[1]?.toLowerCase() ?? ''
          return !PUBLIC_EMAIL_DOMAINS.has(domain)
        })
      : all
    // 按域名折叠归类统计(按数量降序,同数量按域名 alphabetical 保证确定性)
    const byDomain = new Map<string, string[]>()
    for (const e of kept) {
      const d = (e.split('@')[1] ?? '').toLowerCase()
      byDomain.set(d, [...(byDomain.get(d) ?? []), e])
    }
    const groups = [...byDomain.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    const output = kept.length > 0 ? kept.join(format === 'comma' ? ', ' : '\n') : ''
    return { all, kept, groups, output, emptyMsg: text.trim() && kept.length === 0 }
  }, [text, filterPublic, format])

  // CSV:按域名折叠(域名, 数量, 明细),直接可进表格软件
  const csv =
    analysis.groups.length > 0
      ? 'Domain,Count,Emails\n' + analysis.groups.map(([d, list]) => `${d},${list.length},"${list.join('; ')}"`).join('\n')
      : ''

  return (
    <div className="space-y-5">
      {/* 输入区 */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="ee-in" className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {L('inputLabel', 'Text containing emails')}
          </label>
          {text && (
            <button type="button" onClick={() => { pristineRef.current = false; setText('') }}
              className="-my-1 rounded-md px-2 py-1.5 text-xs text-muted-ink hover:text-red-500 dark:text-slate-400 sm:text-sm">
              {L('clear', 'Clear')}
            </button>
          )}
        </div>
        <textarea id="ee-in" value={text} spellCheck={false} rows={6}
          onChange={(e) => { pristineRef.current = false; setText(e.target.value) }}
          placeholder={L('placeholder', 'Paste text with email addresses…')}
          className="w-full rounded-lg border p-4 font-mono text-sm shadow-sm outline-none transition focus:ring-2"
          style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
      </div>

      {/* 选项行:导出格式(换行 / 逗号抄送)+ 公共邮箱过滤 */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="inline-flex overflow-hidden rounded-lg border" style={{ borderColor: 'rgb(var(--border-strong))' }} role="group" aria-label={L('formatLabel', 'Export format')}>
          {([['newline', L('fmtNewline', 'Newline')], ['comma', L('fmtComma', 'Comma (for CC)')]] as const).map(([key, label]) => (
            <button key={key} type="button" onClick={() => setFormat(key)} aria-pressed={format === key}
              className={`px-3.5 py-1.5 text-sm font-medium transition-colors ${format === key ? 'text-white' : ''}`}
              style={format === key
                ? { backgroundColor: 'rgb(var(--primary))' }
                : { backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text-muted))' }}>
              {label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={filterPublic} onChange={(e) => setFilterPublic(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 dark:border-slate-600" />
          {L('filterPublic', 'Filter out public inboxes (Gmail, QQ, Yahoo…)')}
        </label>
      </div>

      {/* 输出区 */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {L('outputLabel', 'Extracted emails')}
            {analysis.kept.length > 0 && (
              <span className="ml-2 font-normal text-xs" style={{ color: 'rgb(var(--text-faint))' }}>
                {L('foundN', '{n} unique').replace('{n}', analysis.kept.length.toLocaleString('en-US'))}
                {filterPublic && analysis.all.length > analysis.kept.length && (
                  ` · ${L('filteredN', '{n} public removed').replace('{n}', String(analysis.all.length - analysis.kept.length))}`
                )}
              </span>
            )}
          </label>
          <CopyButton value={analysis.output} disabled={!analysis.output} />
        </div>
        <textarea readOnly value={analysis.output || (analysis.emptyMsg ? L('noEmailsFound', 'No emails found') : '')} placeholder={L('resultPlaceholder', 'Result will appear here...')} rows={6}
          className="w-full rounded-lg border-2 p-4 font-mono text-sm outline-none"
          style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }} />
      </div>

      {/* 按域名折叠归类统计 */}
      {analysis.groups.length > 0 && (
        <div>
          <span className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {L('domainTitle', 'By domain')}
          </span>
          <div className="flex flex-wrap gap-2" role="status" aria-live="polite">
            {analysis.groups.map(([domain, list]) => (
              <span key={domain}
                className="rounded-full border px-3 py-1 font-mono text-xs"
                style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text-subtle))' }}>
                {domain} <strong style={{ color: 'rgb(var(--text))' }}>×{list.length}</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {csv && (
        <ResultActions summary={analysis.output} filename="emails.csv" downloadContent={csv} mime="text/csv;charset=utf-8;" copyLabel={L('exportCsv', 'Export to CSV')} />
      )}
      <p className="rounded-md p-3 text-xs" style={{ backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text-subtle))' }}>
        {L('note', '📧 Extracts all email addresses from any text. Deduplicates automatically. Comma output is ready for the CC field; the domain filter removes public inboxes (Gmail, QQ, Yahoo…) so business domains stand out.')}
      </p>
    </div>
  )
}
