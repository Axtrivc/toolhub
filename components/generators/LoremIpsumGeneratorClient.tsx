'use client'

import { useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '../CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { loremIpsumGeneratorL10n } from '@/lib/i18n/tools-l10n/lorem-ipsum-generator'

const tui = makeRegistryTui({ 'lorem-ipsum-generator': loremIpsumGeneratorL10n })

// ── Lorem Ipsum 生成器 ──
const LOREM_WORDS = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ')

type LoremUnit = 'paragraphs' | 'sentences' | 'words'

// 各生成单位的数量上限
const LOREM_UNIT_MAX: Record<LoremUnit, number> = { paragraphs: 20, sentences: 100, words: 200 }

// 经典开头(start with lorem 勾选时用于第一段/第一句/开头几个词)
const LOREM_CLASSIC_WORDS = 'lorem ipsum dolor sit amet'.split(' ')

const LOREM_CLASSIC_SENTENCE = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.'

export function LoremIpsumGeneratorClient() {
  const { locale } = useApp()
  // 取本地化 UI 串;缺失回退英文(SSR 恒英文)。
  const L = (key: string, fb: string) => tui('lorem-ipsum-generator', locale, key, fb)

  const [unit, setUnit] = useState<LoremUnit>('paragraphs')
  const [count, setCount] = useState('3')
  const [startWithLorem, setStartWithLorem] = useState(true)
  const [output, setOutput] = useState('')

  // override 供「换一批」单击直出(此时不能依赖最新 state);onClick 处
  // 必须 () => generate(),避免把 MouseEvent 当 override 传入
  const generate = (override?: string) => {
    const n = Math.min(Math.max(1, Number(override ?? count) || 1), LOREM_UNIT_MAX[unit])
    const randWord = () => LOREM_WORDS[Math.floor(Math.random() * LOREM_WORDS.length)]
    const randSentence = () => {
      const words = 8 + Math.floor(Math.random() * 12)
      const ws = Array.from({ length: words }, randWord)
      ws[0] = ws[0][0].toUpperCase() + ws[0].slice(1)
      return ws.join(' ') + '.'
    }
    let out: string
    if (unit === 'words') {
      const ws = Array.from({ length: n }, randWord)
      if (startWithLorem) {
        for (let i = 0; i < Math.min(n, LOREM_CLASSIC_WORDS.length); i++) ws[i] = LOREM_CLASSIC_WORDS[i]
      }
      ws[0] = ws[0][0].toUpperCase() + ws[0].slice(1)
      out = ws.join(' ')
    } else if (unit === 'sentences') {
      const parts = Array.from({ length: n }, randSentence)
      if (startWithLorem) parts[0] = LOREM_CLASSIC_SENTENCE
      out = parts.join(' ')
    } else {
      const paras = Array.from({ length: n }, () => {
        const sentences = 4 + Math.floor(Math.random() * 4)
        return Array.from({ length: sentences }, randSentence).join(' ')
      })
      if (startWithLorem) paras[0] = `${LOREM_CLASSIC_SENTENCE} ${paras[0]}`
      out = paras.join('\n\n')
    }
    setOutput(out)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="lorem-unit" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('unit', 'Unit')}</label>
          <select
            id="lorem-unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value as LoremUnit)}
            className="w-36 rounded-lg border border-[rgb(var(--border-strong))] bg-[rgb(var(--bg-card))] p-3 text-[rgb(var(--text))] shadow-sm outline-none transition focus:ring-2"
          >
            <option value="paragraphs">{L('unitParagraphs', 'Paragraphs')}</option>
            <option value="sentences">{L('unitSentences', 'Sentences')}</option>
            <option value="words">{L('unitWords', 'Words')}</option>
          </select>
        </div>
        <div>
          <label htmlFor="lorem-count" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('count', 'Count')}</label>
          <input id="lorem-count" type="number" min="1" max={LOREM_UNIT_MAX[unit]} value={count} onChange={(e) => setCount(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') generate() }} autoComplete="off" className="w-28 rounded-lg border border-[rgb(var(--border-strong))] bg-[rgb(var(--bg-card))] p-3 tabular-nums text-[rgb(var(--text))] shadow-sm outline-none transition focus:ring-2" />
        </div>
        <label className="flex cursor-pointer items-center gap-2 pb-3 text-sm" style={{ color: 'rgb(var(--text-muted))' }}>
          <input
            type="checkbox"
            checked={startWithLorem}
            onChange={(e) => setStartWithLorem(e.target.checked)}
            className="h-4 w-4 rounded border-[rgb(var(--border-strong))] text-brand-600 focus:ring-brand-500"
          />
          {L('startWithLorem', 'Start with "Lorem ipsum"')}
        </label>
        <button onClick={() => generate()} className="btn btn-primary">{L('generate', '📝 Generate')}</button>
        {output && <CopyButton value={output} />}
      </div>
      {output && (
        // 20 段上限约两千词,不约束高度时换一批按钮会被推出视口;内部滚动解决
        <div role="status" aria-live="polite" className="max-h-[480px] overflow-y-auto whitespace-pre-line rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg-card))] p-4 text-sm leading-relaxed text-[rgb(var(--text-muted))] shadow-sm">
          {output}
        </div>
      )}
      {/* 结果就地换一批:长输出时不必滚回顶部找 Generate(样式同工厂 Reset 按钮) */}
      {output && (
        <div>
          <button
            type="button"
            onClick={() => generate()}
            className="rounded-lg border px-3 py-1.5 text-sm transition-colors hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
            style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}
          >
            ♻️ {L('regenerate', 'Regenerate')}
          </button>
        </div>
      )}
      <CalculatorNote>
        {L(
          'note',
          '📄 Generates placeholder text for mockups, designs, and layouts. Based on a 1st-century BC text by Cicero.',
        )}
      </CalculatorNote>
    </div>
  )
}
