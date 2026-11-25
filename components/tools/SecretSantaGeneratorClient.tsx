'use client'

import { useCallback, useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { randInt } from './batch34Tools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { SecretSantaGeneratorL10n } from '@/lib/i18n/tools-l10n/secret-santa-generator'

const tui = makeRegistryTui({ 'secret-santa-generator': SecretSantaGeneratorL10n })

/** Fisher-Yates 洗牌(crypto 随机) */
function shuffled<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// ══════════════════════ 🎅 Secret Santa Generator ══════════════════════

/**
 * 带互斥约束的闭环配对:assign[i] = i 送礼对象的下标。
 * 候选接收者按 crypto 洗牌、约束最多的人先安置 + 回溯,保证有解必找到、
 * 无解返回 null(不静默降级成"允许抽自己")。
 */
function findAssignment(n: number, bannedFor: (i: number) => Set<number>): number[] | null {
  const candidates: number[][] = []
  for (let i = 0; i < n; i++) {
    const list: number[] = []
    for (let j = 0; j < n; j++) {
      if (j !== i && !bannedFor(i).has(j)) list.push(j)
    }
    candidates.push(shuffled(list))
  }
  // 约束最多(候选最少)的送礼人先安置 —— 与图着色的 MRV 启发一致
  const order = [...Array(n).keys()].sort((a, b) => candidates[a].length - candidates[b].length)
  const used = new Array<boolean>(n).fill(false)
  const assign = new Array<number>(n).fill(-1)
  const dfs = (k: number): boolean => {
    if (k === n) return true
    const giver = order[k]
    for (const recv of candidates[giver]) {
      if (used[recv]) continue
      used[recv] = true
      assign[giver] = recv
      if (dfs(k + 1)) return true
      used[recv] = false
      assign[giver] = -1
    }
    return false
  }
  return dfs(0) ? assign : null
}

export function SecretSantaGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('secret-santa-generator', locale, key, fb)
  const sample = getCalculatorSample('secret-santa-generator')

  const [namesText, setNamesText] = useState(sample?.names ?? '')
  const [exclText, setExclText] = useState(sample?.exclusions ?? '')
  const [assign, setAssign] = useState<string[] | null>(null)
  const [error, setError] = useState('')
  const [revealIdx, setRevealIdx] = useState('')

  const names = useMemo(() => {
    const seen = new Set<string>()
    return namesText.split(/\r?\n/).map((x) => x.trim()).filter((x) => {
      if (!x) return false
      const k = x.toLowerCase()
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
  }, [namesText])

  // 互斥对解析:"A - B"(连字符两侧须有空格)/ "A -> B" / "A & B" / "A, B" / "A / B" 都收。
  // 裸 "-" 不当分隔符:否则带连字符的名字(Mary-Jane - Bob)被拆成 3 段永远报错。
  // 大小写不敏感匹配名单。
  const exclPairs = useMemo(() => exclText.split(/\r?\n/).map((x) => x.trim()).filter(Boolean), [exclText])

  const draw = useCallback(() => {
    setError('')
    if (names.length < 3) {
      setAssign(null)
      setError(`⚠️ ${L('errMin', 'Enter at least 3 participants.')}`)
      return
    }
    const lowerIdx = new Map<string, number>(names.map((nm, i) => [nm.toLowerCase(), i]))
    const banned: Set<number>[] = names.map(() => new Set<number>())
    for (const line of exclPairs) {
      const parts = line.split(/\s*->\s*|\s*[&,\/]\s*|\s+-\s+/).map((p) => p.trim()).filter(Boolean)
      if (parts.length !== 2) {
        setAssign(null)
        setError(`⚠️ ${L('errBadPair', 'Could not read pair: {line}').replace('{line}', line)}`)
        return
      }
      const a = lowerIdx.get(parts[0].toLowerCase())
      const b = lowerIdx.get(parts[1].toLowerCase())
      if (a === undefined || b === undefined) {
        setAssign(null)
        setError(`⚠️ ${L('errUnknown', 'Pair "{line}" uses a name that is not in the list.').replace('{line}', line)}`)
        return
      }
      banned[a].add(b)
      banned[b].add(a)
    }
    const result = findAssignment(names.length, (i) => banned[i])
    if (!result) {
      setAssign(null)
      setError(`⚠️ ${L('errImpossible', 'No valid draw exists with these exclusions — every pairing blocks someone. Loosen a rule and draw again.')}`)
      return
    }
    setAssign(result.map((recv) => names[recv]))
    setRevealIdx('')
  }, [names, exclPairs, locale])

  const revealTarget = assign && revealIdx !== '' ? assign[Number(revealIdx)] : ''
  const message = assign && revealIdx !== ''
    ? L('msgTemplate', '🎁 Secret Santa\n{from}, you are buying a gift for: {to}\nKeep it secret!')
        .replace('{from}', names[Number(revealIdx)] ?? '')
        .replace('{to}', revealTarget)
    : ''

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="ss-names" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {L('namesLabel', 'Participants — one per line (min 3)')}
          </label>
          <textarea id="ss-names" value={namesText} onChange={(e) => setNamesText(e.target.value)} rows={8}
            placeholder={'Alice\nBob\nCarla\nDev\nEmma\nFrank'}
            className="w-full rounded-lg border p-4 text-sm outline-none transition focus:ring-2"
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
          {names.length > 0 && (
            <p className="mt-1 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
              {L('nNames', '{n} participants').replace('{n}', String(names.length))}
              {exclPairs.length > 0 ? ` · ${L('nExcl', '{n} exclusion pairs').replace('{n}', String(exclPairs.length))}` : ''}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="ss-excl" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
            {L('exclLabel', 'Exclusion pairs — one per line (optional)')}
          </label>
          <textarea id="ss-excl" value={exclText} onChange={(e) => setExclText(e.target.value)} rows={8}
            placeholder={'Alice - Bob\nCarla - Dev'}
            className="w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2"
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
          <p className="mt-1 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
            {L('exclHint', 'Couples or teammates who must not draw each other, e.g. Alice - Bob. Separators: ->, &, comma, or a hyphen with spaces on both sides — hyphenated names like Mary-Jane keep working.')}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={draw} className="btn btn-primary">🎅 {L('drawBtn', 'Draw names')}</button>
        {assign && <button type="button" onClick={draw} className="btn btn-secondary">🔁 {L('redraw', 'Draw again')}</button>}
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">{error}</div>
      )}

      {assign && (
        <div className="space-y-4 rounded-xl border p-4" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-card))' }}>
          {/* A-2:ToolLayout 只提供 h1,组件内首个标题层级应为 h2 */}
          <h2 className="text-sm font-bold uppercase tracking-wide" style={{ color: 'rgb(var(--text-muted))' }}>
            {L('revealTitle', 'Reveal one at a time — pass the device around')}
          </h2>
          <select
            aria-label={L('whoLabel', 'Who are you?')}
            value={revealIdx}
            onChange={(e) => setRevealIdx(e.target.value)}
            className="w-full max-w-xs rounded-lg border p-3 text-sm shadow-sm outline-none transition focus:ring-2"
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
          >
            <option value="">{L('whoLabel', 'Who are you?')}</option>
            {names.map((nm, i) => <option key={nm} value={i}>{nm}</option>)}
          </select>
          {revealTarget && (
            <div role="status" aria-live="polite" className="rounded-xl border px-6 py-4" style={{ borderColor: 'rgb(var(--primary) / 0.3)', backgroundColor: 'rgb(var(--primary) / 0.06)' }}>
              <div className="text-[10px] font-medium uppercase tracking-widest" style={{ color: 'rgb(var(--text-subtle))' }}>
                {L('givesTo', 'You are buying a gift for')}
              </div>
              <div className="mt-1 text-2xl font-bold" style={{ color: 'rgb(var(--primary))' }}>🎁 {revealTarget}</div>
              <div className="mt-3">
                <CopyButton value={message} label={L('copyMsg', 'Copy message')} />
              </div>
            </div>
          )}
        </div>
      )}
      <CalculatorNote>{L('note', '🎅 A closed-loop draw: everyone gives once and receives once, nobody draws themselves, and exclusion pairs (couples, teammates) never land on each other. Pairing is found with crypto-shuffled backtracking — it either returns a valid draw or tells you the rules are impossible. Results never leave this page.')}</CalculatorNote>
    </div>
  )
}
