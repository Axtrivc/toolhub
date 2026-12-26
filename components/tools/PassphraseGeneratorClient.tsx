'use client'

import { useCallback, useEffect, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { randInt } from './batch34Tools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { PassphraseGeneratorL10n } from '@/lib/i18n/tools-l10n/passphrase-generator'
import { EFF_WORDS } from '@/lib/eff-wordlist'
import { CalculatorField } from '@/components/calculator/CalculatorField'

// ══════════════════════ 🔑 Passphrase Generator ══════════════════════

/**
 * 内建 256 词英文常用词表(3-9 字母、无撇号)。
 * 2^8 = 256 → 每个词恰好贡献 8 位熵,估算不需要对数心算。
 */
const PASSPHRASE_WORDS: readonly string[] = EFF_WORDS


const tui = makeRegistryTui({ 'passphrase-generator': PassphraseGeneratorL10n })

// ══════════════════════ 🔑 Passphrase Generator ══════════════════════

/**
 * 内建 256 词英文常用词表(3-9 字母、无撇号)。
 * 2^8 = 256 → 每个词恰好贡献 8 位熵,估算不需要对数心算。
 */
const WORDS_256: string[] = (
  'apple anchor arrow amber autumn avenue azure bacon bamboo banjo basil beach berry birch bison blaze ' +
  'bloom bolt brave bread brick brisk brook brush bubble bucket buffalo cabin cactus camel candle canoe ' +
  'canvas canyon cargo carousel castle cedar cherry chili chimney cider circus clay cliff cloak cloud clover ' +
  'coast cocoa comet compass copper coral cosmic cotton coyote crane crayon creek cricket crimson crystal cubic ' +
  'cumin daisy dawn deco delta denim dew diamond dinner dolphin domino donut dragon dune dusty ' +
  'eagle earth echo eclipse edge elder elbow elk ember emerald empire energy engine espresso essay exile ' +
  'falcon fable feather fern fiddle fig filter finch fjord flame flint float flora flute foam fog ' +
  'forest fossil fox frost fudge fuel gadget galaxy garden garlic gazelle gecko gem ghost giant ginger ' +
  'glacier glass glide globe glow gold gondola gopher granite grape gravity green grill grove guitar gulf ' +
  'gust harbor harvest hawk hazel heather hedge herb hive honey hood horizon hornet humid husky ice ' +
  'igloo indigo ivory jackal jaguar jasmine jetty jewel jigsaw jolly jungle juniper kayak kelp kernel kestrel ' +
  'kettle koala lagoon lantern lava lavender leaf legacy lemon lens lichen lilac lily limestone linen lion ' +
  'lizard llama lobster locket lotus lumber lunar lynx magnet mahogany mango maple marble marina marsh meadow ' +
  'melon meteor mighty mint mirror mist mocha molar moment monkey monsoon moon moose morning mosaic ' +
  'moss mountain muffin mulberry museum mustang nebula nectar needle nest night noble nomad noodle north nova ' +
  'nutmeg oak oasis ocean octopus olive onyx opera orbit orchid osprey otter owl oxide oyster paddle zephyr zenith'
).split(' ')

const SEPARATORS = [
  { label: 'hyphen  -', value: '-' },
  { label: 'dot  .', value: '.' },
  { label: 'underscore  _', value: '_' },
  { label: 'plus  +', value: '+' },
  { label: 'space', value: ' ' },
]

export function PassphraseGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('passphrase-generator', locale, key, fb)

  const [wordCount, setWordCount] = useState(4)
  const [sep, setSep] = useState('-')
  const [capitalize, setCapitalize] = useState(false)
  const [digits, setDigits] = useState(0)
  const [passphrase, setPassphrase] = useState('')

  const generate = useCallback(() => {
    const words: string[] = []
    for (let i = 0; i < wordCount; i++) {
      const w = PASSPHRASE_WORDS[randInt(PASSPHRASE_WORDS.length)]
      words.push(capitalize ? w[0].toUpperCase() + w.slice(1) : w)
    }
    let out = words.join(sep)
    for (let i = 0; i < digits; i++) out += String(randInt(10))
    setPassphrase(out)
  }, [wordCount, sep, capitalize, digits])

  // 挂载后才首次生成:SSR/水合首帧恒空串,不产生服务端/客户端随机分叉
  useEffect(() => {
    generate()
  }, [generate])

  // 熵:EFF 大词表恰 7,776 词 → 每词 log2(7776) ≈ 12.92 bits;十进制后缀每位 log2(10) ≈ 3.32 bits
  const bits = Math.round(wordCount * Math.log2(PASSPHRASE_WORDS.length) + digits * Math.log2(10))
  const verdict =
    bits >= 80 ? L('verdictGreat', 'Excellent') :
    bits >= 64 ? L('verdictStrong', 'Strong') :
    bits >= 48 ? L('verdictFair', 'Fair') :
    L('verdictWeak', 'Weak')

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-stretch overflow-hidden rounded-lg border-2 border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
          <code
            className="flex-1 break-all px-4 py-4 font-mono text-lg text-slate-900 dark:text-slate-100 sm:text-xl"
            aria-label={L('generatedLabel', 'Generated passphrase')}
          >
            {passphrase || <span className="text-slate-300 dark:text-slate-600">{L('clickGenerate', 'Click generate')}</span>}
          </code>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
          <span>{L('entropyLabel', 'Entropy')}: <strong>{bits} {L('bits', 'bits')}</strong> · {verdict}</span>
          <span className="hidden sm:inline">{L('entropyHint', 'Each word adds ~12.92 bits (7,776-word EFF list); each digit adds ~3.32.')}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={generate} className="btn btn-primary">🔁 {L('regenerate', 'Regenerate')}</button>
        <CopyButton value={passphrase} label={L('copyPassphrase', 'Copy Passphrase')} disabled={!passphrase} />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="pg-words" className="text-sm font-medium text-slate-700 dark:text-slate-300">{L('wordCount', 'Words')}</label>
          <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-sm font-semibold text-brand-600 dark:bg-brand-900/30 dark:text-brand-400">{wordCount}</span>
        </div>
        <input id="pg-words" type="range" min={3} max={10} value={wordCount}
          onChange={(e) => setWordCount(Number(e.target.value))} className="w-full accent-brand-600" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="pg-sep" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{L('separator', 'Separator')}</label>
          <select id="pg-sep" value={sep} onChange={(e) => setSep(e.target.value)}
            className="w-full rounded-lg border p-3 text-sm shadow-sm outline-none transition focus:ring-2"
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}>
            {SEPARATORS.map((s) => (
              <option key={s.value} value={s.value}>{L(`sep.${s.value === ' ' ? 'space' : s.value}`, s.label)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="pg-digits" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{L('digits', 'Trailing digits')}</label>
          <select id="pg-digits" value={String(digits)} onChange={(e) => setDigits(Number(e.target.value))}
            className="w-full rounded-lg border p-3 text-sm shadow-sm outline-none transition focus:ring-2"
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}>
            {[0, 1, 2].map((n) => <option key={n} value={n}>{n === 0 ? L('none', 'None') : `${n} ${L('digitWord', n === 1 ? 'digit' : 'digits')}`}</option>)}
          </select>
        </div>
        <label className="flex cursor-pointer items-center gap-2 self-end rounded-lg border p-3 text-sm text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          style={{ borderColor: 'rgb(var(--border-strong))' }}>
          <input type="checkbox" checked={capitalize} onChange={(e) => setCapitalize(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-800" />
          {L('capitalize', 'Capitalize each word')}
        </label>
      </div>

      <CalculatorNote>{L('note', '🔑 Words are drawn from the EFF Large Wordlist (7,776 words, log2(7776) ≈ 12.92 bits/word) with crypto-grade randomness: four words give ~51.7 bits, six give ~77.5, and seven give ~90.5. Generation is 100% offline.')}</CalculatorNote>
    </div>
  )
}
