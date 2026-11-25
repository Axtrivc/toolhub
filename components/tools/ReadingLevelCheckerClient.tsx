'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote, ResultCard } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { ReadingLevelCheckerL10n } from '@/lib/i18n/tools-l10n/reading-level-checker'

const tui = makeRegistryTui({ 'reading-level-checker': ReadingLevelCheckerL10n })

// ── 阅读级别(Flesch)──
function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!w) return 0
  if (w.length <= 3) return 1
  const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '')
  const groups = trimmed.match(/[aeiouy]{1,2}/g)
  return Math.max(1, groups ? groups.length : 1)
}

export function ReadingLevelCheckerClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('reading-level-checker', locale, key, fb)
  const [text, setText] = useState('')

  const stats = useMemo(() => {
    const sentences = text.split(/[.!?]+(\s|$)/).filter((s) => s && s.trim())
    const words = text.split(/\s+/).filter((w) => /[a-zA-Z]/.test(w))
    if (words.length < 3 || sentences.length === 0) return null
    const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0)
    const W = words.length
    const S = sentences.length
    const fleschEase = 206.835 - 1.015 * (W / S) - 84.6 * (syllables / W)
    const fkGrade = 0.39 * (W / S) + 11.8 * (syllables / W) - 15.59
    const longest = sentences
      .map((s) => ({ s: s.trim(), n: s.split(/\s+/).filter(Boolean).length }))
      .sort((a, b) => b.n - a.n)[0]
    return {
      ease: Math.round(fleschEase * 10) / 10,
      grade: Math.max(0, Math.round(fkGrade * 10) / 10),
      words: W,
      sentences: S,
      avgWords: Math.round((W / S) * 10) / 10,
      hardestLen: longest.n,
    }
  }, [text])

  const easeLabel =
    stats == null ? '' :
    stats.ease >= 90 ? L('easeVeryEasy', 'Very easy — 5th grade') :
    stats.ease >= 80 ? L('easeEasy', 'Easy — 6th grade') :
    stats.ease >= 70 ? L('easeFairlyEasy', 'Fairly easy — 7th grade') :
    stats.ease >= 60 ? L('easeStandard', 'Standard — 8th-9th grade') :
    stats.ease >= 50 ? L('easeFairlyHard', 'Fairly difficult — 10th-12th grade') :
    stats.ease >= 30 ? L('easeDifficult', 'Difficult — college level') :
    L('easeVeryHard', 'Very confusing — graduate level')

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="rl-text" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Paste your text')}</label>
        <textarea id="rl-text" value={text} onChange={(e) => setText(e.target.value)} rows={8}
          placeholder={L('placeholder', 'Paste at least three sentences for meaningful scores…')}
          className="w-full rounded-lg border p-4 text-sm outline-none transition focus:ring-2"
          style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
      </div>

      {stats && (
        <>
          {/* ResultCard 自带 role=status(逐卡播报);外层不再包 live,避免嵌套双报 */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ResultCard label={L('fleschEase', 'Flesch reading ease')} highlight value={`${stats.ease} · ${easeLabel}`} />
            <ResultCard label={L('fkGrade', 'Flesch-Kincaid grade level')} value={`${stats.grade}`} />
            <ResultCard label={L('wordsSentences', 'Words / sentences')} value={`${stats.words} / ${stats.sentences}`} />
            <ResultCard label={L('avgSentenceLen', 'Avg sentence length')} value={`${stats.avgWords} ${L('wordsUnit', 'words')}`} />
          </div>
          {stats.hardestLen >= 25 && (
            <p className="rounded-lg border p-3 text-xs" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text-muted))' }}>
              ✂️ {L('longestSentenceHint', 'Your longest sentence runs {n} words — consider splitting it.').replace('{n}', String(stats.hardestLen))}
            </p>
          )}
        </>
      )}
      <CalculatorNote>{L('note', '📖 Formulas run fully offline: Flesch ease = 206.835 − 1.015 × words/sentence − 84.6 × syllables/word. General web copy targets 60-70; legal and academic text legitimately scores lower.')}</CalculatorNote>
    </div>
  )
}
