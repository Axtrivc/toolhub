'use client'

// Micro-interactions in this file: Adapted from guanmo-ai/ui-moments (MIT). See THIRD_PARTY_NOTICES.md.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Printer, History as HistoryIcon } from 'lucide-react'
import { useApp } from './providers/AppProviders'
import { t } from '@/lib/i18n'
import { CopyButton } from './CopyButton'
import { canAnimate, momentTiming, stripCheck } from './motion/moments'

interface ResultActionsProps {
  /** 复制用的纯文本摘要(通常含输入 + 结果) */
  summary: string
  /** 下载文件名(含扩展名),如 'calculation-result.csv' / 'conversion-result.txt' */
  filename: string
  /** 下载内容(纯文本)。与 summary 可以不同(如 CSV vs 人类可读文本) */
  downloadContent: string
  /** MIME 类型,默认 text/plain */
  mime?: string
  /** 禁用(如尚无结果) */
  disabled?: boolean
  /** 自定义「复制」按钮标签,默认用 i18n 的 toolCopySummary */
  copyLabel?: string
  /**
   * 深度分享参数(可选):当前工具输入的 query 参数映射,如
   * { amount: '300000', rate: '6.5' }。传入即渲染「Share Link」按钮,
   * 点击组装 `${origin}${pathname}?...` 完整 URL 写入剪贴板 ——
   * 他人点开链接即还原完整计算场景(带参反链,裂变流量入口)。
   */
  shareParams?: Record<string, string>
  /** 可选分享按钮文案;不传沿用全局 i18n 默认标签 */
  shareLabel?: string
  /** 复制成功后的文字(✓ 由组件统一添加) */
  shareCopiedLabel?: string
  /**
   * 「Print Report」按钮(默认 true):点击 window.print() 触发浏览器打印,
   * 配合 globals.css 的 @media print 排版输出机构级 A4 报告
   * (隐藏 Header/Footer/广告/FAQ 等,顶部注入报告抬头)。
   * 纯展示型工具(无输入结果可打印)可显式传 false 关闭。
   */
  enablePrint?: boolean
  /**
   * 本地计算历史(可选):传入即渲染「History (N)」图标按钮 —— N 为当前
   * 工具的本地历史条数(localStorage 微标),点击回调打开历史抽屉。
   * 目前由 makeCalculatorClient 工厂统一传入(抽屉本体也在工厂渲染);
   * 其他工具需要时同样可用。
   */
  history?: {
    count: number
    onOpen: () => void
  }
}

/**
 * 打印报告抬头 —— 屏显隐藏,仅 @media print 时可见(globals.css .print-only)。
 * URL 与日期依赖 window/Date,挂载后才填充(SSR 渲染占位,保持水合一致)。
 */
function PrintReportHeader() {
  const { locale } = useApp()
  const [info, setInfo] = useState<{ url: string; date: string } | null>(null)
  useEffect(() => {
    setInfo({
      url: window.location.href.split(/[?#]/)[0],
      date: new Date().toLocaleDateString(locale === 'en' ? 'en-US' : locale, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    })
  }, [locale])
  return (
    <div className="print-only print-report-header">
      <div className="print-report-brand">ToolHub Calculation Report</div>
      <div className="print-report-meta">
        <span>{info?.url ?? ''}</span>
        {info && (
          <>
            <span aria-hidden="true"> · </span>
            <span>
              {t(locale, 'printReportGenerated')}: {info.date}
            </span>
          </>
        )}
      </div>
    </div>
  )
}

/**
 * 结果操作行 —— Copy(复制摘要)+ Download(下载结果)+ Share Link(带参深链)
 *
 * 设计:把「复制人类可读摘要」「下载文件」「复制带参分享链接」组合成一行,
 * 供计算器/转换器结果区统一调用。比单点 CopyButton 多了下载与分享能力。
 *
 * 文件下载用 Blob + a[download],纯客户端,无需后端。
 * MIME 默认 text/plain;导出 CSV 时传 'text/csv;charset=utf-8;'。
 * 分享链接用 URLSearchParams 组装,绝对地址(origin+pathname)保证
 * 粘贴到论坛/社群后可直接访问;剪贴板失败时回退 execCommand。
 *
 * 动画(adapted from guanmo-ai/ui-moments, MIT,样式见 app/moments.css):
 *  - Download Ring:点击即同步下载文件,随后环形进度 → ✓ 描边(宽度不变,无布局抖动);
 *  - Share Link:同 CopyButton 的图标 → ✓ + 文案上滑切换;
 *  - 状态经 sr-only aria-live 播报;reduced-motion 下瞬时切换。
 */
export function ResultActions({
  summary,
  filename,
  downloadContent,
  mime = 'text/plain;charset=utf-8;',
  disabled,
  copyLabel,
  shareParams,
  shareLabel,
  shareCopiedLabel,
  enablePrint = true,
  history,
}: ResultActionsProps) {
  const { locale } = useApp()
  // Download Ring (adapted from guanmo-ai/ui-moments, MIT): idle → loading(ring) → done(✓) → idle
  const [dlState, setDlState] = useState<'idle' | 'loading' | 'done'>('idle')
  const dlTimersRef = useRef<ReturnType<typeof setTimeout>[]>([])
  const [linkCopied, setLinkCopied] = useState(false)
  // "Link copied!" 回退计时器:重复复制时重置;卸载时清理
  const linkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (linkTimerRef.current) clearTimeout(linkTimerRef.current)
      dlTimersRef.current.forEach(clearTimeout)
    },
    [],
  )

  const handleDownload = useCallback(() => {
    if (!downloadContent) return
    const blob = new Blob([downloadContent], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    // 文件已同步交付;环形进度只是 ~0.55s 的确认动画(reduced-motion 直接 ✓)
    dlTimersRef.current.forEach(clearTimeout)
    const ringMs = canAnimate() ? momentTiming('ring').duration : 0
    setDlState(ringMs ? 'loading' : 'done')
    dlTimersRef.current = [
      ...(ringMs ? [setTimeout(() => setDlState('done'), ringMs)] : []),
      setTimeout(() => setDlState('idle'), ringMs + 1500),
    ]
  }, [downloadContent, filename, mime])

  const handleShareLink = useCallback(async () => {
    if (!shareParams) return
    // 过滤空值后组装带 query 的绝对地址;与 urlState 同约定:
    // 等于默认值的字段由调用方过滤,链接保持干净。
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(shareParams)) {
      if (v !== '') params.set(k, v)
    }
    const qs = params.toString()
    const shareUrl = `${window.location.origin}${window.location.pathname}${qs ? `?${qs}` : ''}`
    const armReset = () => {
      if (linkTimerRef.current) clearTimeout(linkTimerRef.current)
      linkTimerRef.current = setTimeout(() => setLinkCopied(false), 1500)
    }
    try {
      await navigator.clipboard.writeText(shareUrl)
      setLinkCopied(true)
      armReset()
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = shareUrl
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        setLinkCopied(true)
        armReset()
      } catch {
        // ignore
      }
      document.body.removeChild(textarea)
    }
  }, [shareParams])

  return (
    <>
      {/* 打印抬头:屏显隐藏,进 @media print 后成为报告页眉
          (放在 .no-print 操作行之外,避免被打印隐藏规则吞掉) */}
      {enablePrint && <PrintReportHeader />}
      <div className="tool-actions no-print flex flex-wrap items-center gap-2">
      <CopyButton value={summary} label={copyLabel || t(locale, 'toolCopySummary')} disabled={disabled} />
      <button
        type="button"
        onClick={handleDownload}
        disabled={disabled || !downloadContent}
        data-state={dlState}
        className={`btn moment-dl motion-safe:active:scale-95 ${dlState === 'done' ? 'btn-primary' : 'btn-secondary'} disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <span className="moment-dl-label">
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 3v10m0 0-4-4m4 4 4-4M4 16.5h12" />
          </svg>
          {t(locale, 'toolDownload')}
        </span>
        <svg className="moment-dl-ring" viewBox="0 0 24 24" aria-hidden="true">
          <circle className="moment-dl-track" cx="12" cy="12" r="10" />
          <circle className="moment-dl-bar" cx="12" cy="12" r="10" />
        </svg>
        <svg className="moment-dl-check" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4.5 10.5l3.5 3.5 7.5-8" />
        </svg>
      </button>
      {shareParams && (
        <button
          type="button"
          onClick={handleShareLink}
          disabled={disabled}
          data-done={linkCopied ? '' : undefined}
          className={`btn motion-safe:active:scale-95 ${linkCopied ? 'btn-primary' : 'btn-secondary'} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {/* Copy Button morph (ui-moments):链环图标 → ✓ 描边,文案上滑切换 */}
          <span className="moment-copy-icon" aria-hidden="true">
            <svg className="moment-clip" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
              <path d="M8.5 11.5a3 3 0 0 0 4.24 0l2.5-2.5a3 3 0 0 0-4.24-4.24l-.75.75" />
              <path d="M11.5 8.5a3 3 0 0 0-4.24 0l-2.5 2.5a3 3 0 0 0 4.24 4.24l.75-.75" />
            </svg>
            <svg className="moment-check" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4.5 10.5l3.5 3.5 7.5-8" />
            </svg>
          </span>
          <span className="moment-swap">
            <span>{shareLabel ?? t(locale, 'shareLink')}</span>
            <span aria-hidden="true">{stripCheck(shareCopiedLabel ?? t(locale, 'linkCopied'))}</span>
          </span>
        </button>
      )}
      {history && (
        <button
          type="button"
          onClick={history.onOpen}
          disabled={disabled}
          className="btn btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={`${t(locale, 'historyButton')} (${history.count})`}
        >
          <HistoryIcon className="h-4 w-4" aria-hidden="true" />
          {t(locale, 'historyButton')}
          {/* 最近计算条数微标,如 History (3) */}
          {history.count > 0 && (
            <span className="tabular-nums opacity-80">({history.count})</span>
          )}
        </button>
      )}
      {enablePrint && (
        <button
          type="button"
          onClick={() => window.print()}
          disabled={disabled}
          className="btn btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
          title={t(locale, 'toolPrintReport')}
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          {t(locale, 'toolPrintReport')}
        </button>
      )}
      </div>
      {/* 下载 / 分享链接状态播报(按钮自身可访问名称保持不变) */}
      <span className="sr-only" role="status" aria-live="polite">
        {dlState === 'done'
          ? stripCheck(t(locale, 'toolDownloaded'))
          : linkCopied
            ? stripCheck(shareCopiedLabel ?? t(locale, 'linkCopied'))
            : ''}
      </span>
    </>
  )
}
