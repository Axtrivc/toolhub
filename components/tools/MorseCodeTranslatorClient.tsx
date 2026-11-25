'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { MorseCodeTranslatorL10n } from '@/lib/i18n/tools-l10n/morse-code-translator'

const tui = makeRegistryTui({ 'morse-code-translator': MorseCodeTranslatorL10n })

// ── 摩斯电码 ──
const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--',
  '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', "'": '.----.',
  '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...',
  ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-',
  '"': '.-..-.', '@': '.--.-.',
}

const REVERSE_MORSE: Record<string, string> = Object.fromEntries(Object.entries(MORSE_MAP).map(([k, v]) => [v, k]))

function encodeMorse(text: string): string {
  // 首尾去掉、中间连续空白(含多行粘贴的 \n \r)折叠成单个空格后映射词分隔符
  // '/',不静默丢弃也不重复——否则 "a \n b" 会产生 '////' 连串分隔符
  // (音频里词间隔被放大数倍),首尾空白也会留下游离的 '/'
  return text.toUpperCase().trim().replace(/\s+/g, ' ').split('')
    .map((ch) => (ch === ' ' ? '/' : MORSE_MAP[ch] ?? '')).filter(Boolean).join(' ')
}

function decodeMorse(morse: string): string {
  // 词分隔两种写法都收:'/';或 2 个及以上连续空格(FAQ 教的就是这两种)。
  // 若只按 /\s+/ 整体切词,双空格分词会被坍缩成连写("SOS  SOS" → "SOSSOS")
  return morse.trim().split(/\s*\/\s*|\s{2,}/).filter(Boolean).map((word) =>
    word.split(/\s+/).map((tok) => REVERSE_MORSE[tok] ?? '?').join(''),
  ).join(' ')
}

export function MorseCodeTranslatorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('morse-code-translator', locale, key, fb)
  const sample = getCalculatorSample('morse-code-translator')
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [input, setInput] = useState(sample?.text ?? '')
  // 复用同一个 AudioContext:浏览器每页只允许创建约 6 个,每次播放新建
  // 会在第 7 次左右耗尽配额且被 catch 静默吞掉,Play 按钮永久失效
  const audioRef = useRef<AudioContext | null>(null)
  // 播放中状态:Web Audio 是提前调度、同步返回,没有天然"播完"回调 ——
  // 取最后一个音符的 stop 时间算出总时长,期间禁用按钮并换文案
  // (快速连点不再叠着把整段声音再排一遍),unmount 时清掉句柄
  const [playing, setPlaying] = useState(false)
  const playTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (playTimer.current !== null) clearTimeout(playTimer.current) }, [])

  const output = useMemo(() => (mode === 'encode' ? encodeMorse(input) : decodeMorse(input)), [mode, input])

  // 音频播放:标准点=1 单位 @ 600Hz,划=3,符号间 1,字符间 3,词间 7
  const play = useCallback(() => {
    if (!output || mode !== 'encode' || playing) return
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctx) return
      let ctx = audioRef.current
      if (!ctx || ctx.state === 'closed') {
        ctx = new Ctx()
        audioRef.current = ctx
      }
      // 自动播放策略:浏览器挂起时先 resume,否则调度的音符不会发声
      if (ctx.state === 'suspended') void ctx.resume()
      const unit = 0.09
      let t = ctx.currentTime + 0.1
      let lastStop = t
      for (const tok of output.split(' ')) {
        if (tok === '/') { t += unit * 4; continue }
        for (const sym of tok) {
          const dur = sym === '.' ? unit : unit * 3
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.frequency.value = 600
          osc.connect(gain)
          gain.connect(ctx.destination)
          gain.gain.setValueAtTime(0.15, t)
          gain.gain.setValueAtTime(0, t + dur)
          osc.start(t)
          osc.stop(t + dur)
          lastStop = t + dur
          t += dur + unit
        }
        t += unit * 2
      }
      if (playTimer.current !== null) clearTimeout(playTimer.current)
      setPlaying(true)
      playTimer.current = setTimeout(
        () => setPlaying(false),
        Math.max(0, (lastStop - ctx.currentTime) * 1000),
      )
    } catch { /* audio unavailable */ }
  }, [output, mode, playing])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {([['encode', L('toMorse', 'Text → Morse')], ['decode', L('fromMorse', 'Morse → Text')]] as const).map(([m, label]) => (
          <button key={m} type="button" onClick={() => { setMode(m); setInput('') }} aria-pressed={mode === m}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              mode === m ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300' : ''
            }`}
            style={mode === m ? undefined : { borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
            {label}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="mc-in" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
          {mode === 'encode' ? L('inText', 'Your text') : L('inMorse', 'Morse code (. and -, space between letters, / between words)')}
        </label>
        <textarea id="mc-in" value={input} onChange={(e) => setInput(mode === 'encode' ? e.target.value : e.target.value.replace(/[^.\-/ \n\r]/g, ''))}
          rows={4} spellCheck={false}
          placeholder={mode === 'encode' ? 'SOS we are sinking' : '... --- ...'}
          className="w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2"
          style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
      </div>

      {output && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('resultLabel', 'Result')}</span>
            <div className="flex gap-2">
              {mode === 'encode' && (
                <button type="button" onClick={play} disabled={playing}
                  className="btn btn-secondary disabled:cursor-not-allowed disabled:opacity-60">
                  {playing ? `♪ ${L('playPlaying', 'Playing…')}` : `▶ ${L('play', 'Play audio')}`}
                </button>
              )}
              <CopyButton value={output} />
            </div>
          </div>
          <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-sm whitespace-pre-wrap" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{output}</pre>
        </div>
      )}
      <CalculatorNote>{L('note', '📡 International Morse standard: dot = 1 unit, dash = 3, intra-character gap = 1, letter gap = 3, word gap = 7. Audio plays at 600 Hz with exactly that timing.')}</CalculatorNote>
    </div>
  )
}
