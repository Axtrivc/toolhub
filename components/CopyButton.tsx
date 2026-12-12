'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useApp } from './providers/AppProviders'
import { t } from '@/lib/i18n'
import { stripCheck } from './motion/moments'

interface CopyButtonProps {
  value: string | (() => string)
  label?: string
  disabled?: boolean
}

/**
 * 通用复制按钮 - i18n 反馈 + 主题适配 + 微交互动画
 *
 * Copy feedback — Adapted from guanmo-ai/ui-moments (MIT) "Copy Button":
 *  - 剪贴板图标缩小淡出,✓ 描边绘制入场(stroke-dashoffset);
 *  - 文案上滑切换(idle ↑ 出 / copied ↑ 入),两段文案叠在同一 grid 格,
 *    按钮宽度取两者较大值 —— 状态切换零布局抖动;
 *  - 屏幕阅读器:独立 sr-only aria-live 区播报「Copied」,按钮可访问名称不变;
 *  - prefers-reduced-motion:全局规则把过渡压到 0,状态瞬时切换。
 * 样式见 app/moments.css。
 */
export function CopyButton({ value, label, disabled }: CopyButtonProps) {
  const { locale } = useApp()
  const [copied, setCopied] = useState(false)
  // "✓ Copied" 回退计时器:重复复制时重置;卸载时清理,避免对已卸载组件 setState
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const armCopiedReset = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(false), 1500)
  }, [])

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  const handleCopy = useCallback(async () => {
    const text = typeof value === 'function' ? value() : value
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      armCopiedReset()
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        setCopied(true)
        armCopiedReset()
      } catch {
        // ignore
      }
      document.body.removeChild(textarea)
    }
  }, [value, armCopiedReset])

  const idleLabel = label || t(locale, 'toolCopy')
  const doneLabel = stripCheck(t(locale, 'toolCopied'))

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        disabled={disabled || !value}
        data-done={copied ? '' : undefined}
        className={`btn motion-safe:active:scale-95 ${copied ? 'btn-primary' : 'btn-secondary'} disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <span className="moment-copy-icon" aria-hidden="true">
          <svg className="moment-clip" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
            <rect x="6.5" y="6.5" width="10" height="10" rx="2.5" />
            <path d="M13.5 6.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v7a1.5 1.5 0 0 0 1.5 1.5h1.5" />
          </svg>
          <svg className="moment-check" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M4.5 10.5l3.5 3.5 7.5-8" />
          </svg>
        </span>
        <span className="moment-swap">
          <span>{idleLabel}</span>
          <span aria-hidden="true">{doneLabel}</span>
        </span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? doneLabel : ''}
      </span>
    </>
  )
}
