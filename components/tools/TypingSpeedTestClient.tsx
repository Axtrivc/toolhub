'use client'

import { useEffect, useMemo, useState } from 'react'
import { CalculatorNote, ResultCard } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { randInt } from './batch14FunTools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { TypingSpeedTestL10n } from '@/lib/i18n/tools-l10n/typing-speed-test'

const tui = makeRegistryTui({ 'typing-speed-test': TypingSpeedTestL10n })

// ── 打字速度测试 ──
/** 模式一:English Quotes —— 经典金句(扩充题库) */
const QUOTE_PROMPTS = [
  'The quick brown fox jumps over the lazy dog while the cat watches from the warm windowsill without much interest at all.',
  'Programming is the art of telling another human what one wants the computer to do before translating it into symbols it obeys.',
  'She sold seashells by the seashore, but the shells she sold were surely not the same as the shells others sought that day.',
  'A journey of a thousand miles begins with a single step, and so does every essay, program, and half-finished side project.',
  'Coffee tastes best in the quiet hour before the city wakes, when the machines hum softly and nobody expects a reply yet.',
  'Simplicity is the ultimate sophistication: the best code reads like prose and hides the hard decisions it took to get there.',
  'The best time to plant a tree was twenty years ago; the second best time is today, and the same goes for learning to type.',
  'Details are not details; they make the design, and every keystroke you practice is one of those small, decisive details.',
]

/** 模式二:Code Snippets —— 程序员高频代码语法 */
const CODE_PROMPTS = [
  'const total = items.reduce((acc, item) => acc + item.price * item.qty, 0);',
  "if (user?.profile?.email) { sendWelcome(user.profile.email); }",
  'SELECT id, name, created_at FROM users WHERE status = 1 ORDER BY created_at DESC;',
  '<button type="button" className="btn-primary" onClick={() => setOpen(true)}>Save</button>',
  'def greet(name: str) -> str:\n    return f"Hello, {name}!"',
  'docker run -d --name db -p 5432:5432 -e POSTGRES_PASSWORD=secret postgres:17',
  'git switch -c feature/typing-test && npm install --save-dev typescript',
  'try { const res = await fetch(url, { method: "POST", body: JSON.stringify(data) }); }',
]

/** 模式三:Multilingual —— 依当前 locale 匹配的谚语/金句(en 回退英语格言) */
const MULTI_PROMPTS: Record<string, string[]> = {

  es: [
    'El que madruga, Dios lo ayuda; pero el que practica mecanografía, el teclado lo premia.',
    'Más vale pájaro en mano que cien volando, y más vale precisión que cien palabras por minuto.',
    'Poco a poco se anda lejos, y tecla a tecla se escribe un libro entero.',
    'La práctica hace al maestro, y la constancia hace al gran mecanógrafo.',
    'No dejes para mañana lo que puedes teclear hoy mismo.',
  ],
  de: [
    'Übung macht den Meister, und regelmäßiges Tippen macht den Tasten-Virtuosen.',
    'Aller Anfang ist schwer, doch jede Zeile Code beginnt mit dem ersten Anschlag.',
    'Wer rastet, der rostet; wer tippt, der bleibt flink auf den Tasten.',
    'Morgen, morgen, nur nicht heute — sagen alle faulen Leute; tippe lieber heute.',
    'Viele Hände machen leicht ein Ende, aber nur deine Hände schreiben deinen Code.',
  ],
  en: [
    'Practice does not make perfect; only perfect practice makes perfect, so aim every keystroke.',
    'Slow is smooth, and smooth is fast — accuracy first, speed follows on its own.',
    'The early bird catches the worm, and the accurate typist catches the deadline.',
  ],
}

type TypingMode = 'quotes' | 'code' | 'multi'

interface TypeStats { wpmGross: number; wpmNet: number; accuracy: number; elapsed: number }

/** 结算:5 字符 = 1 词的标准口径(对 CJK 句子同样适用,统一可比) */
function computeTypeStats(prompt: string, typed: string, startedAt: number): TypeStats {
  // 整段粘贴会在同一毫秒内触发结算:耗时 0 → 除以 0 → WPM 显示 Infinity。
  // 耗时下限钳到 1 秒(正常手打远超 1s,读数不受影响)
  const elapsedMs = Math.max(Date.now() - startedAt, 1000)
  const elapsedMin = elapsedMs / 60000
  const words = prompt.length / 5
  const errors = [...typed].filter((c, i) => c !== prompt[i]).length
  return {
    wpmGross: Math.round(words / elapsedMin),
    wpmNet: Math.max(0, Math.round((words - errors) / elapsedMin)),
    accuracy: Math.round(((prompt.length - errors) / prompt.length) * 100),
    elapsed: Math.round(elapsedMs / 1000),
  }
}

export function TypingSpeedTestClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('typing-speed-test', locale, key, fb)
  const [mode, setMode] = useState<TypingMode>('quotes')
  // SSR 恒定首帧(mode 默认 + idx=0),挂载后/切模式/切语言再随机抽句:
  // crypto 随机放进 useState 初始化器会在服务端/客户端各抽一次,
  // 抽中不同句子即 hydration mismatch
  const pool = useMemo(() => {
    if (mode === 'code') return CODE_PROMPTS
    if (mode === 'multi') return MULTI_PROMPTS[locale] ?? MULTI_PROMPTS.en
    return QUOTE_PROMPTS
  }, [mode, locale])
  const [promptIdx, setPromptIdx] = useState(0)
  const [typed, setTyped] = useState('')
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [done, setDone] = useState<TypeStats | null>(null)

  // 换模式 / 换语言(题库随之切换)→ 重抽题目并清空进度(挂载时也跑一次 = 首次随机)
  useEffect(() => {
    setPromptIdx(randInt(pool.length))
    setTyped('')
    setStartedAt(null)
    setDone(null)
  }, [pool])

  const prompt = pool[promptIdx % pool.length]
  // 输满但仍有错:可继续退格修改,或回车/按钮手动结算
  const fullLength = typed.length >= prompt.length
  const hasError = fullLength && typed !== prompt

  // 打满且完全正确 → 自动结算;有错则等待用户退格修复或手动结算
  useEffect(() => {
    if (startedAt === null || done) return
    if (typed.length >= prompt.length && typed === prompt) {
      setDone(computeTypeStats(prompt, typed, startedAt))
    }
  }, [typed, startedAt, prompt, done])

  const finishManually = () => {
    if (done || startedAt === null || !fullLength) return
    setDone(computeTypeStats(prompt, typed, startedAt))
  }

  const reset = () => {
    setPromptIdx(randInt(pool.length))
    setTyped('')
    setStartedAt(null)
    setDone(null)
  }

  const onChange = (v: string) => {
    if (done) return
    if (!startedAt && v.length > 0) setStartedAt(Date.now())
    setTyped(v.slice(0, prompt.length))
  }

  // 打字过程中的实时毛 WPM:每次击键触发重渲染自然刷新读数。
  // 计时 ≥2s 且已输入 ≥5 字符后才显示,避免开头半秒出现荒谬的巨大值;SSR 期恒为 null
  const elapsedMs = startedAt !== null ? Date.now() - startedAt : 0
  const liveWpm =
    !done && startedAt !== null && typed.length >= 5 && elapsedMs > 2000
      ? Math.round(typed.length / 5 / (elapsedMs / 60000))
      : null

  return (
    <div className="space-y-5">
      {/* 模式切换:English Quotes / Code Snippets / Multilingual(依 locale) */}
      <div className="flex flex-wrap gap-2">
        {([['quotes', L('modeQuotes', 'English Quotes')], ['code', L('modeCode', 'Code Snippets')], ['multi', L('modeMulti', 'Multilingual')]] as const).map(([m, label]) => (
          <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              mode === m ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300' : ''
            }`}
            style={mode === m ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
            {label}
          </button>
        ))}
      </div>

      {/* 每字符一个 span 的逐字高亮会被屏读软件按字母逐个朗读成噪音(A-4):
          渲染细节容器 aria-hidden,另用 sr-only 段落给出原始句子,
          屏读用户仍能拿到需要抄写的文本 */}
      <p className="sr-only">{prompt}</p>
      {/* whitespace-pre-wrap:代码题库含真实的换行与缩进,默认空白折叠会把它们
          显示成单个空格,打字者"看到的"与"要输入的"不一致 */}
      <div aria-hidden="true" className="whitespace-pre-wrap rounded-lg border p-4 font-mono text-base leading-relaxed" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))' }}>
        {[...prompt].map((ch, i) => {
          const state = i < typed.length ? (typed[i] === ch ? 'ok' : 'bad') : 'pending'
          return (
            <span key={i}
              className={state === 'ok' ? 'text-green-600 dark:text-green-400' : state === 'bad' ? 'bg-red-200 text-red-800 line-through dark:bg-red-900/60 dark:text-red-200' : ''}
              style={state === 'pending' ? { color: 'rgb(var(--text-subtle))' } : undefined}>
              {ch}
            </span>
          )
        })}
      </div>
      <div>
        <label htmlFor="ts-in" className="sr-only">{L('typeHere', 'Type here')}</label>
        <textarea id="ts-in" value={typed} onChange={(e) => onChange(e.target.value)} rows={3}
          onKeyDown={(e) => {
            // 回车手动结算:仅在输满(可能有错)时生效——正确输满已自动结算
            if (e.key === 'Enter' && !e.shiftKey && fullLength && !done) {
              e.preventDefault()
              finishManually()
            }
          }}
          placeholder={L('startTyping', 'Start typing here — the clock starts on your first keystroke')}
          autoFocus
          className="w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2"
          style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
      </div>

      {done ? (
        <div role="status" aria-live="polite" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <ResultCard label={L('netWpm', 'Net WPM')} highlight value={String(done.wpmNet)} sublabel={L('netExplain', 'errors subtracted')} />
          <ResultCard label={L('grossWpm', 'Gross WPM')} value={String(done.wpmGross)} />
          <ResultCard label={L('accuracy', 'Accuracy')} value={`${done.accuracy}%`} />
          <ResultCard label={L('timeSec', 'Time')} value={`${done.elapsed}s`} />
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
          <span>
            {L('progress', '{n}/{m} characters').replace('{n}', String(typed.length)).replace('{m}', String(prompt.length))}
            {liveWpm !== null && ` · ${liveWpm} ${L('wpmUnit', 'WPM')}`}
          </span>
          <span className="flex items-center gap-2">
            {/* 打满但有错:提示可退格修复,或手动结算(打字手感闭环) */}
            {hasError && (
              <>
                <span role="status">{L('fixHint', 'Backspace to fix, or finish as-is')}</span>
                <button type="button" onClick={finishManually}
                  className="rounded-md border px-2.5 py-1 font-medium"
                  style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
                  {L('finishBtn', 'Finish ⏎')}
                </button>
              </>
            )}
            <button type="button" onClick={reset} className="-my-1 rounded-md px-2 py-1 hover:text-red-500">{L('reset', 'Reset')}</button>
          </span>
        </div>
      )}
      {done && (
        <button type="button" onClick={reset} className="btn btn-primary">{L('tryAgain', 'Try another sentence')}</button>
      )}
      <CalculatorNote>{L('note', '⌨️ Net WPM follows the standard formula: characters ÷ 5 per minute minus errors. Three modes: classic quotes, programmer code snippets, and multilingual proverbs matched to your language. Made a typo at the end? Backspace to fix it before finishing. Average adults type 38-42 net; professional transcriptionists exceed 80.')}</CalculatorNote>
    </div>
  )
}
