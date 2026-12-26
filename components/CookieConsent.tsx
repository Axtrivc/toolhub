'use client'

import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { LocaleLink as Link } from './LocaleLink'
import { useApp } from './providers/AppProviders'
import { t } from '@/lib/i18n'

/**
 * 轻量 Cookie 同意横幅 - 合规(EU GDPR / 加州 CCPA / AdSense 政策要求)
 *
 * 设计:
 *  - 纯 localStorage,无第三方脚本,不阻塞首屏(首屏后挂载)。
 *  - 用户选择后存入 localStorage('toolhub-cookie-consent'),不再重复弹出。
 *  - 仅展示"接受 / 仅必要"两个选项,符合 AdSense 与一般合规最低要求。
 *  - 链接到隐私政策,让用户了解 cookie 用途。
 *  - 文案 3 语本地化(cookieAriaLabel / cookieBody / cookiePrivacyLink /
 *    cookieAcceptAll / cookieNecessaryOnly)。
 *
 * 与 AdSense 的关系:AdSense 的个性化广告默认依赖用户同意(EU/UK)。
 * 本组件写入的同意状态同时是广告投放开关 —— AdSlot / AdSenseScript 读取
 * 同一 CONSENT_STORAGE_KEY,采用 Opt-out 门控:仅当值为 'necessary'
 * (用户显式拒绝)时不注入/渲染广告,未选择与 'all' 全量放行。未做选择
 * 的自然流量(约 90%)不再因未点横幅而丢广告展示。
 * 写入后派发 CONSENT_CHANGED_EVENT,让同页签的 AdSlot 即时响应(跨页签走原生 storage 事件)。
 */
/** 同意状态 localStorage key(AdSlot 读取同一 key 做广告门控) */
export const CONSENT_STORAGE_KEY = 'toolhub-cookie-consent'
/** 同页签同意状态变更通知事件(AdSlot 监听;跨页签由原生 storage 事件覆盖) */
export const CONSENT_CHANGED_EVENT = 'toolhub-cookie-consent-changed'

export function CookieConsent() {
  const { locale } = useApp()
  const [visible, setVisible] = useState(false)

  const savedScroll = useRef(0)
  useEffect(() => {
    // 延迟到首屏后判断,避免影响 LCP
    const timer = setTimeout(() => {
      try {
        if (!localStorage.getItem(CONSENT_STORAGE_KEY)) {
          savedScroll.current = window.scrollY
          setVisible(true)
        }
      } catch {
        // 隐私模式 localStorage 不可用时,默认不显示,避免阻塞
      }
    }, 800)
    return () => clearTimeout(timer)
  }, [])

  useLayoutEffect(() => {
    const pane = document.getElementById('site-scrollport')
    if (visible && pane && getComputedStyle(pane).overflowY === 'auto') {
      pane.scrollTop = savedScroll.current
    } else if (!visible && savedScroll.current) {
      window.scrollTo(0, savedScroll.current)
      savedScroll.current = 0
    }
  }, [visible])

  const decide = (choice: 'all' | 'necessary') => {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice)
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT))
    savedScroll.current = document.getElementById('site-scrollport')?.scrollTop ?? 0
    setVisible(false)
  }

  if (!visible) return null

  // cookieBody 含 {privacy} 占位,需把占位替换为可点击的隐私政策内链。
  // 用本地化的 cookiePrivacyLink 标签作为分隔符 split,得到 [before, after]。
  const privacyLabel = t(locale, 'cookiePrivacyLink')
  const body = t(locale, 'cookieBody', { privacy: privacyLabel })
  const [bodyBefore, bodyAfter = ''] = body.split(privacyLabel)

  return (
    <div
      data-embed-hide
      role="dialog"
      aria-label={t(locale, 'cookieAriaLabel')}
      className="cookie-consent fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-50 w-[calc(100%-2rem)] max-w-[360px] rounded-xl border border-on-dark/15 bg-surface-dark p-6 text-on-dark sm:right-5"
    >
      {/* 关闭 ×:与"仅必要"同义(只存 necessary,不再弹出),让横幅一键让出右下角内容 */}
      <button
        type="button"
        onClick={() => decide('necessary')}
        aria-label={t(locale, 'cookieDismiss')}
        className="absolute right-2 top-1 sm:right-3 sm:top-3 flex h-7 w-7 items-center justify-center rounded-full text-lg leading-none text-on-dark-soft transition hover:bg-dark-elevated hover:text-on-dark"
      >
        ×
      </button>
      <p className="hidden pr-6 text-sm leading-relaxed sm:block">
        {bodyBefore}
        <Link href="/privacy/" className="text-primary underline decoration-primary/60 underline-offset-2">
          {privacyLabel}
        </Link>
        {bodyAfter}
      </p>
      <p className="pr-8 text-xs leading-tight sm:hidden">
        {locale === 'de' ? 'Optionale Cookies zulassen?' : locale === 'es' ? '¿Permitir cookies opcionales?' : 'Allow optional cookies?'}{' '}
        <Link href="/privacy/" className="text-primary underline">{privacyLabel}</Link>
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => decide('all')}
          className="btn btn-primary text-sm"
        >
          {t(locale, 'cookieAcceptAll')}
        </button>
        <button
          type="button"
          onClick={() => decide('necessary')}
          className="btn border border-on-dark/20 bg-dark-elevated text-sm text-on-dark"
        >
          {t(locale, 'cookieNecessaryOnly')}
        </button>
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Close cookie banner"
          title="Close"
          className="ml-4 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-sm transition hover:bg-slate-100 sm:ml-6 dark:hover:bg-slate-800"
          style={{ borderColor: 'rgb(var(--border))', color: 'rgb(var(--text-muted))' }}
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>
    </div>
  )
}
