'use client'

import { useCallback, useState } from 'react'
import { useApp } from '@/components/providers/AppProviders'
import { tuiFromEntry, type ToolL10n } from '@/lib/i18n/tool-l10n-core'
import { EncoderDecoderTool } from '../tools/EncoderDecoderTool'

/**
 * 编码/解码双向工具集中定义(Base64 / URL / HTML)
 *
 * 每个工具 = 一个 <EncoderDecoderTool> 实例,内置 Mode Toggle (Encode ↔ Decode)。
 * pSEO 路由与 SEO metadata 由各自 page.tsx 独立保留;本文件只负责把对立的两个方向
 * 统一成一个可切换方向的组件,从 encode 入口一键切 decode(反之亦然)。
 *
 * transform 函数从原 batchDevTools.tsx 原样迁移(UTF-8 安全的 Base64、HTML textarea 反转义等)。
 */

// ── Base64 编解码 ──
export function Base64CodecTool({ initialMode = 'encode', slug = 'base64-encoder', l10n }: { initialMode?: 'encode' | 'decode'; slug?: string; l10n?: ToolL10n }) {
  const { locale } = useApp()
  // l10n 未传 → tuiFromEntry 返回 fallback(英文原值),行为与改造前一致。
  const L = (key: string, fb: string) => tuiFromEntry(l10n, locale, key, fb)
  return (
    <EncoderDecoderTool
      initialMode={initialMode}
      slug={slug}
      l10n={l10n}
      encode={{
        inputLabel: 'Text to encode',
        outputLabel: 'Base64',
        defaultInput: 'Hello World',
        transform: (t) => {
          try {
            const bytes = new TextEncoder().encode(t)
            let s = ''
            // 超长输入性能防护:整段粘贴大文件时逐字节字符串拼接会明显卡顿,
            // 按块(0x8000)批量 String.fromCharCode,保持线性耗时
            for (let i = 0; i < bytes.length; i += 0x8000) {
              s += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000)) as number[])
            }
            return btoa(s)
          } catch {
            return L('encodeFailed', '⚠️ Cannot encode')
          }
        },
        note: '🔐 Base64 encodes binary data as text. Common in emails, data URIs, and APIs. Note: it is NOT encryption.',
      }}
      decode={{
        inputLabel: 'Base64 to decode',
        outputLabel: 'Decoded text',
        defaultInput: 'SGVsbG8gV29ybGQ=',
        transform: (t) => {
          // D2 错误定位:先做字符集预检,指认第一个非法字符及其位置
          //(atob 只抛不带位置的 SyntaxError;去空白后按清洗串计数)
          // '=' 须放行:标准带 padding 的输入(含本工具编码输出)都含 '=',
          // 位置是否合法交给下方 atob 判定(如 "SGV=sbG8=" 走 generic 报错)
          const s = t.replace(/\s+/g, '')
          const bad = /[^A-Za-z0-9+/\-_=]/.exec(s)
          if (bad) {
            return L(
              'b64UnexpectedChar',
              '⚠️ Invalid Base64 — unexpected character "{c}" at position #{n}. Expected A–Z a–z 0–9 + / - _ (= padding is optional)',
            ).replace('{c}', bad[0]).replace('{n}', String(bad.index + 1))
          }
          try {
            // 兼容 base64url(-/_ 字符,如 JWT 段)与省略 padding 的输入
            let x = s.replace(/-/g, '+').replace(/_/g, '/')
            while (x.length % 4) x += '='
            const bin = atob(x)
            const bytes = new Uint8Array(bin.length)
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
            return new TextDecoder().decode(bytes)
          } catch {
            return L('b64GenericErr', '⚠️ Invalid Base64 — check that nothing was truncated or mangled when pasting')
          }
        },
        note: '🔓 Paste valid Base64 to decode. Handles UTF-8 properly.',
      }}
    />
  )
}

// ── URL 编解码 ──
export function URLCodecTool({ initialMode = 'encode', slug = 'url-encoder', l10n }: { initialMode?: 'encode' | 'decode'; slug?: string; l10n?: ToolL10n }) {
  const { locale } = useApp()
  // l10n 未传 → tuiFromEntry 返回 fallback(英文原值),行为与改造前一致。
  const L = (key: string, fb: string) => tuiFromEntry(l10n, locale, key, fb)
  // 编码口径:Component (encodeURIComponent) ↔ Full URI (encodeURI);
  // 解码另提供可选的 + → 空格开关(表单提交的 query string 里 + 表示空格)。
  const [fullUri, setFullUri] = useState(false)
  const [plusToSpace, setPlusToSpace] = useState(false)

  const restoreOptions = useCallback((params: URLSearchParams) => {
    setFullUri(params.get('target') === 'uri')
    setPlusToSpace(params.get('plus') === '1')
  }, [])

  return (
    <div className="space-y-5">
      {/* 编码口径切换(Component ↔ Full URI) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-wide" style={{ color: 'rgb(var(--text-subtle))' }}>
          {L('uriTarget', 'Target')}
        </span>
        <div
          className="inline-flex max-w-full flex-wrap overflow-hidden rounded-lg border"
          style={{ borderColor: 'rgb(var(--border-strong))' }}
          role="group"
          aria-label={L('uriTarget', 'Target')}
        >
          {([
            { key: 'component', label: L('componentMode', 'Component (encodeURIComponent)'), active: !fullUri, onClick: () => setFullUri(false) },
            { key: 'fullUri', label: L('fullUriMode', 'Full URI (encodeURI)'), active: fullUri, onClick: () => setFullUri(true) },
          ] as const).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={opt.onClick}
              aria-pressed={opt.active}
              className={`px-4 py-1.5 text-sm font-medium transition-colors ${opt.active ? 'text-white' : ''}`}
              style={
                opt.active
                  ? { backgroundColor: 'rgb(var(--primary))' } // brand-600
                  : { backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text-muted))' }
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
        {/* + → 空格(仅解码生效):处理 application/x-www-form-urlencoded 的 query */}
        <label className="ml-1 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={plusToSpace}
            onChange={(e) => setPlusToSpace(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 dark:border-slate-600"
          />
          {L('plusToSpace', 'Treat + as space when decoding')}
        </label>
      </div>

      <EncoderDecoderTool
        shareOptions={{ target: fullUri ? 'uri' : 'component', plus: plusToSpace ? '1' : '0' }}
        restoreOptions={restoreOptions}
        initialMode={initialMode}
        slug={slug}
        l10n={l10n}
        encode={{
          inputLabel: 'Text to encode',
          outputLabel: 'URL-encoded',
          defaultInput: 'hello world & friends?',
          transform: (t) => (fullUri ? encodeURI(t) : encodeURIComponent(t)),
          note: '🔗 Encodes special characters for safe use in URLs. Spaces become %20, & becomes %26.',
        }}
        decode={{
          inputLabel: 'URL-encoded text',
          outputLabel: 'Decoded',
          defaultInput: 'hello%20world%20%26%20friends%3F',
          transform: (t) => {
            // D2 错误定位:% 后没跟两位十六进制(如孤立的 % 或 "%zz")时,
            // decodeURIComponent 只抛 "URI malformed" 不带位置——先扫出第一个
            // 孤立百分号并指明序号,让用户能定位粘贴串里的出错点
            const stray = /%(?![0-9A-Fa-f]{2})/.exec(t)
            if (stray) {
              return L(
                'strayPercent',
                '⚠️ Stray "%" at position #{n} — percent-escapes need two hex digits, like %20 or %26',
              ).replace('{n}', String(stray.index + 1))
            }
            try {
              const s = plusToSpace ? t.replace(/\+/g, ' ') : t
              return fullUri ? decodeURI(s) : decodeURIComponent(s)
            } catch {
              return L('invalidEscape', '⚠️ Invalid percent-escape — escapes must look like %XX (two hex digits)')
            }
          },
          note: '🔗 Decodes %20 back to spaces, %26 back to &, etc.',
        }}
      />
    </div>
  )
}

// ── HTML 转义/反转义 ──
export function HTMLEscapeTool({ initialMode = 'encode', slug = 'html-escape', l10n }: { initialMode?: 'encode' | 'decode'; slug?: string; l10n?: ToolL10n }) {
  return (
    <EncoderDecoderTool
      initialMode={initialMode}
      slug={slug}
      l10n={l10n}
      encode={{
        inputLabel: 'Text or HTML',
        outputLabel: 'Escaped HTML',
        defaultInput: '<a href="x">Tom & Jerry</a>',
        transform: (t) =>
          t
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;'),
        note: '🌐 Escapes & < > " and \'. Use before inserting user input into HTML to prevent XSS.',
      }}
      decode={{
        inputLabel: 'Escaped HTML',
        outputLabel: 'Unescaped text',
        defaultInput: '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&lt;/a&gt;',
        transform: (t) => {
          const el = document.createElement('textarea')
          el.innerHTML = t
          return el.value
        },
        note: '🌐 Reverses HTML entities back to characters. Safe — uses a detached textarea element.',
      }}
    />
  )
}
