'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { LocaleLink as Link } from './LocaleLink'
import { useApp } from './providers/AppProviders'
import {
  CONTACT_TOPICS,
  contactFormCopy,
  type ContactTopic,
} from '@/lib/i18n/pages'

const TURNSTILE_SCRIPT_ID = 'contact-turnstile-script'
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
const CONTACT_EMAIL = 'contact@axtrivc.com'

interface TurnstileOptions {
  sitekey: string
  action: string
  language: string
  callback: (token: string) => void
  'expired-callback': () => void
  'error-callback': () => void
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileOptions) => string
  reset: (widgetId: string) => void
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

interface ContactFormState {
  name: string
  email: string
  topic: '' | ContactTopic
  toolUrl: string
  message: string
  website: string
}

const EMPTY_FORM: ContactFormState = {
  name: '',
  email: '',
  topic: '',
  toolUrl: '',
  message: '',
  website: '',
}

type FormStatus = 'idle' | 'success' | 'error' | 'rate-limited' | 'verification'

const inputClassName =
  'mt-2 min-h-11 w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-base text-ink placeholder:text-muted-ink'

export function ContactForm() {
  const { locale } = useApp()
  const copy = contactFormCopy[locale] ?? contactFormCopy.en
  const [form, setForm] = useState<ContactFormState>({ ...EMPTY_FORM })
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState<FormStatus>('idle')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileFailed, setTurnstileFailed] = useState(false)
  const submitLock = useRef(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetRef = useRef<string | null>(null)

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return

    let cancelled = false
    const container = containerRef.current
    const scriptSelector = `#${TURNSTILE_SCRIPT_ID}`

    const removeWidget = () => {
      if (widgetRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetRef.current)
        } catch {
          // A widget may already have removed itself after an expiry or navigation.
        }
      }
      widgetRef.current = null
    }

    const renderWidget = () => {
      if (cancelled || !container || !window.turnstile) return
      removeWidget()
      try {
        widgetRef.current = window.turnstile.render(container, {
          sitekey: TURNSTILE_SITE_KEY,
          action: 'contact',
          // This effect is recreated for each locale. The cancellation guard also
          // prevents an older async script load from rendering the wrong language.
          language: locale,
          callback: (token) => {
            if (!cancelled) setTurnstileToken(token)
          },
          'expired-callback': () => {
            if (!cancelled) setTurnstileToken('')
          },
          'error-callback': () => {
            if (!cancelled) {
              setTurnstileToken('')
              setTurnstileFailed(true)
            }
          },
        })
        setTurnstileFailed(false)
      } catch {
        setTurnstileFailed(true)
      }
    }

    const failWidget = () => {
      if (!cancelled) setTurnstileFailed(true)
    }

    setTurnstileToken('')
    setTurnstileFailed(false)

    let script = document.querySelector<HTMLScriptElement>(scriptSelector)
    if (window.turnstile) {
      renderWidget()
    } else {
      if (!script) {
        script = document.createElement('script')
        script.id = TURNSTILE_SCRIPT_ID
        script.src = TURNSTILE_SCRIPT_SRC
        script.async = true
        script.defer = true
        document.head.appendChild(script)
      }
      script.addEventListener('load', renderWidget)
      script.addEventListener('error', failWidget)
    }

    return () => {
      cancelled = true
      script?.removeEventListener('load', renderWidget)
      script?.removeEventListener('error', failWidget)
      removeWidget()
    }
  }, [locale])

  const updateField = <Key extends keyof ContactFormState>(key: Key, value: ContactFormState[Key]) => {
    setForm((current) => ({ ...current, [key]: value }))
    if (status !== 'idle') setStatus('idle')
  }

  const resetTurnstile = () => {
    setTurnstileToken('')
    if (widgetRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetRef.current)
      } catch {
        // The next submit still requires a fresh token if the widget disappeared.
      }
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // State alone cannot stop two submit events fired in the same render frame.
    if (submitLock.current) return
    if (!TURNSTILE_SITE_KEY || !turnstileToken || turnstileFailed) {
      setStatus('verification')
      return
    }

    submitLock.current = true
    setSubmitting(true)
    setStatus('idle')

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        cache: 'no-store',
        credentials: 'same-origin',
        body: JSON.stringify({ ...form, turnstileToken }),
      })
      const result = (await response.json().catch(() => null)) as { ok?: boolean } | null

      if (!response.ok || result?.ok !== true) {
        setStatus(response.status === 429 ? 'rate-limited' : 'error')
        resetTurnstile()
        return
      }

      setForm({ ...EMPTY_FORM })
      setStatus('success')
      resetTurnstile()
    } catch {
      // Fetch failures and invalid JSON responses keep every user-entered field.
      setStatus('error')
      resetTurnstile()
    } finally {
      submitLock.current = false
      setSubmitting(false)
    }
  }

  const selectedTopic = form.topic ? copy.topics[form.topic] : copy.topicPlaceholder
  const mailtoBody = [
    `${copy.name}: ${form.name || '—'}`,
    `${copy.email}: ${form.email}`,
    `${copy.topic}: ${selectedTopic}`,
    `${copy.toolUrl}: ${form.toolUrl || '—'}`,
    '',
    form.message,
  ].join('\n')
  const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`${copy.mailtoSubject}: ${selectedTopic}`)}&body=${encodeURIComponent(mailtoBody)}`

  const statusMessage = {
    idle: '',
    success: copy.success,
    error: copy.error,
    'rate-limited': copy.rateLimited,
    verification: TURNSTILE_SITE_KEY ? copy.verificationRequired : copy.verificationUnavailable,
  }[status]

  return (
    <section aria-labelledby="contact-form-heading" className="mt-12 rounded-2xl border border-hairline bg-surface-soft p-5 sm:p-8">
      <h2 id="contact-form-heading" className="!mt-0 !text-3xl">{copy.heading}</h2>
      <p>{copy.intro}</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block font-medium text-ink">
            {copy.name} <span className="font-normal text-muted-ink">({copy.optional})</span>
            <input
              className={inputClassName}
              type="text"
              name="name"
              autoComplete="name"
              maxLength={80}
              placeholder={copy.namePlaceholder}
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
            />
          </label>

          <label className="block font-medium text-ink">
            {copy.email}
            <input
              className={inputClassName}
              type="email"
              name="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder={copy.emailPlaceholder}
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
            />
          </label>
        </div>

        <label className="block font-medium text-ink">
          {copy.topic}
          <select
            className={inputClassName}
            name="topic"
            required
            value={form.topic}
            onChange={(event) => updateField('topic', event.target.value as '' | ContactTopic)}
          >
            <option value="" disabled>{copy.topicPlaceholder}</option>
            {CONTACT_TOPICS.map((topic) => (
              <option key={topic} value={topic}>{copy.topics[topic]}</option>
            ))}
          </select>
        </label>

        <label className="block font-medium text-ink">
          {copy.toolUrl} <span className="font-normal text-muted-ink">({copy.optional})</span>
          <input
            className={inputClassName}
            type="url"
            name="toolUrl"
            inputMode="url"
            maxLength={500}
            placeholder={copy.toolUrlPlaceholder}
            value={form.toolUrl}
            onChange={(event) => updateField('toolUrl', event.target.value)}
          />
        </label>

        <label className="block font-medium text-ink">
          {copy.message}
          <textarea
            className={`${inputClassName} min-h-36 resize-y`}
            name="message"
            required
            minLength={10}
            maxLength={5000}
            placeholder={copy.messagePlaceholder}
            value={form.message}
            onChange={(event) => updateField('message', event.target.value)}
          />
        </label>

        <div className="absolute -left-[10000px] top-auto size-px overflow-hidden" aria-hidden="true">
          <label>
            {copy.website}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={(event) => updateField('website', event.target.value)}
            />
          </label>
        </div>

        {TURNSTILE_SITE_KEY && (
          <div>
            <div ref={containerRef} className="min-h-[65px]" data-testid="contact-turnstile" />
            {turnstileFailed && <p className="mt-2 text-sm text-error">{copy.verificationUnavailable}</p>}
          </div>
        )}

        <div aria-live="polite" aria-atomic="true" className="min-h-6">
          {statusMessage && (
            <p role={status === 'error' || status === 'rate-limited' || status === 'verification' ? 'alert' : 'status'} className={status === 'success' ? 'text-primary-active' : 'text-error'}>
              {statusMessage}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="btn btn-primary" disabled={submitting} aria-busy={submitting}>
            {submitting ? copy.sending : copy.submit}
          </button>
          <a href={mailtoHref} className="text-sm font-medium underline underline-offset-4">
            {copy.mailto}
          </a>
        </div>

        <p className="!mb-0 text-sm text-muted-ink">
          {copy.privacyPrefix}{' '}
          <Link href="/privacy/">{copy.privacyLink}</Link>
        </p>
      </form>
    </section>
  )
}
