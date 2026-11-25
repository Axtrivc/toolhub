'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ResultCard, CalculatorNote } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { fmtNum } from '@/lib/format'
import { ToneGeneratorL10n } from '@/lib/i18n/tools-l10n/tone-generator'
import { cap, selectStyle } from './batch33Tools.shared'

// ══════════════════ Tone Generator(自定义,Web Audio)══════════════════

const NOTE_NAMES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#']

/** 频率 → 最近音名 + 偏差音分(A4 = 440,十二平均律) */
function nearestNote(f: number): string {
  if (!(f >= 20 && f <= 20000)) return '—'
  const n = 12 * Math.log2(f / 440)
  const nearest = Math.round(n)
  const cents = Math.round((n - nearest) * 100)
  const name = NOTE_NAMES[((nearest % 12) + 12) % 12]
  const octave = Math.floor((69 + nearest) / 12) - 1
  const sign = cents === 0 ? '±0' : cents > 0 ? `+${cents}` : String(cents)
  return `${name}${octave} · ${sign} cents`
}

const LOG_MIN = Math.log(20)

const LOG_MAX = Math.log(20000)

export function ToneGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tuiFromEntry(ToneGeneratorL10n, locale, key, fb)

  const [freq, setFreq] = useState(440)
  const [wave, setWave] = useState<OscillatorType>('sine')
  const [volume, setVolume] = useState(40)
  const [duration, setDuration] = useState(3) // 秒;0 = 持续
  const [playing, setPlaying] = useState(false)

  const ctxRef = useRef<AudioContext | null>(null)
  const oscRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  const timerRef = useRef<number | null>(null)

  const freqValid = freq >= 20 && freq <= 20000
  const freqClamped = Math.min(Math.max(freq, 20), 20000)
  const targetGain = Math.max((volume / 100) * 0.5, 0.0001)

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    const ctx = ctxRef.current
    const osc = oscRef.current
    const gain = gainRef.current
    oscRef.current = null
    gainRef.current = null
    setPlaying(false)
    if (!ctx || !osc || !gain) return
    try {
      const now = ctx.currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setTargetAtTime(0.0001, now, 0.02)
      osc.stop(now + 0.12)
    } catch {
      // 已停止
    }
  }, [])

  const play = useCallback(() => {
    stop()
    // AudioContext 只在用户手势回调里创建:SSR/首帧零浏览器 API 调用
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    if (!ctxRef.current) ctxRef.current = new AC()
    const ctx = ctxRef.current
    void ctx.resume()
    const osc = ctx.createOscillator()
    osc.type = wave
    osc.frequency.value = freqClamped
    const gain = ctx.createGain()
    const now = ctx.currentTime
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(targetGain, now + 0.02)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    oscRef.current = osc
    gainRef.current = gain
    setPlaying(true)
    if (duration > 0) {
      timerRef.current = window.setTimeout(() => stop(), duration * 1000)
    }
  }, [stop, wave, freqClamped, targetGain, duration])

  // 播放中实时微调:频率 / 音量 / 波形
  useEffect(() => {
    const ctx = ctxRef.current
    const osc = oscRef.current
    if (!ctx || !osc) return
    try {
      osc.frequency.setTargetAtTime(freqClamped, ctx.currentTime, 0.01)
    } catch {
      // 忽略
    }
  }, [freqClamped])

  useEffect(() => {
    const ctx = ctxRef.current
    const gain = gainRef.current
    if (!ctx || !gain) return
    try {
      gain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.02)
    } catch {
      // 忽略
    }
  }, [targetGain])

  useEffect(() => {
    const osc = oscRef.current
    if (osc) osc.type = wave
  }, [wave])

  // 卸载兜底:停音并关 context
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      try {
        oscRef.current?.stop()
      } catch {
        // 忽略
      }
      try {
        void ctxRef.current?.close()
      } catch {
        // 忽略
      }
    }
  }, [])

  const sliderPos = Math.round(((Math.log(freqClamped) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 1000)
  const onSlider = (pos: number) => setFreq(Math.round(Math.exp(LOG_MIN + ((LOG_MAX - LOG_MIN) * pos) / 1000)))

  const labelStyle = { color: 'rgb(var(--text-muted))' } as const

  return (
    <div className="space-y-5">
      {/* 状态 + 频率大字 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ResultCard
          label={L('frequency', 'Frequency')}
          value={`${fmtNum(freqClamped, 0)} Hz`}
          highlight
          sublabel={L('nearestNote', 'Nearest note') + ': ' + nearestNote(freqClamped)}
        />
        <ResultCard
          label={L('waveform', 'Waveform')}
          value={L(wave, cap(wave))}
          sublabel={playing ? L('playing', 'Playing') : L('idle', 'Idle')}
        />
      </div>

      {/* 频率:对数滑杆 + 数字输入 */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="tone-freq" className="text-sm font-medium" style={labelStyle}>
            {L('frequency', 'Frequency')}
          </label>
          {!freqValid && (
            <span className="text-xs font-medium text-red-500">{L('errFreq', 'Frequency must be between 20 Hz and 20 kHz')}</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <input
            id="tone-freq"
            type="number"
            min={20}
            max={20000}
            value={freq}
            onChange={(e) => setFreq(Number(e.target.value))}
            className="w-28 rounded-lg border p-2.5 text-right font-mono text-sm shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
            style={selectStyle}
          />
          <span className="text-sm" style={labelStyle}>Hz</span>
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={sliderPos}
            onChange={(e) => onSlider(Number(e.target.value))}
            aria-label={L('frequency', 'Frequency')}
            className="w-full accent-brand-600"
          />
        </div>
        <div className="mt-1 flex justify-between text-[11px]" style={{ color: 'rgb(var(--text-subtle))' }}>
          <span>20 Hz</span><span>200 Hz</span><span>2 kHz</span><span>20 kHz</span>
        </div>
        {/* 常用测试音一键直达:市电嗡鸣 / A4 标准音 / 中频参考 / 高频检查(标签纯单位,免译) */}
        <div className="mt-2 flex flex-wrap gap-2">
          {([60, 440, 1000, 10000] as const).map((f) => {
            const active = freqClamped === f
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFreq(f)}
                aria-pressed={active}
                className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                  active ? 'border-brand-600 bg-brand-600 text-white' : ''
                }`}
                style={active ? undefined : selectStyle}
              >
                {f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`}
                {f === 440 ? ' · A4' : ''}
              </button>
            )
          })}
        </div>
      </div>

      {/* 波形 */}
      <div className="flex flex-wrap gap-2">
        {(['sine', 'square', 'triangle', 'sawtooth'] as const).map((w) => (
          <button
            key={w}
            type="button"
            onClick={() => setWave(w)}
            aria-pressed={wave === w}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              wave === w
                ? 'border-brand-600 bg-brand-600 text-white hover:bg-brand-700'
                : 'border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100 dark:border-brand-500/50 dark:bg-brand-950/40 dark:text-brand-300'
            }`}
          >
            {L(w, cap(w))}
          </button>
        ))}
      </div>

      {/* 音量 + 时长 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="tone-vol" className="text-sm font-medium" style={labelStyle}>{L('volume', 'Volume')}</label>
            <span className="font-mono text-sm font-semibold text-brand-600 dark:text-brand-400">{volume}%</span>
          </div>
          <input
            id="tone-vol"
            type="range"
            min={0}
            max={100}
            step={1}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full accent-brand-600"
          />
        </div>
        <div>
          <span className="mb-2 block text-sm font-medium" style={labelStyle}>{L('duration', 'Duration')}</span>
          <div className="flex flex-wrap gap-2">
            {[1, 3, 5, 10, 0].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDuration(d)}
                aria-pressed={duration === d}
                className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                  duration === d ? 'border-brand-600 bg-brand-600 text-white' : ''
                }`}
                style={duration === d ? undefined : selectStyle}
              >
                {d === 0 ? L('continuous', 'Continuous') : `${d} s`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 播放控制 */}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={play} className="btn btn-primary" disabled={!freqValid}>
          ▶ {L('play', 'Play')}
        </button>
        <button
          type="button"
          onClick={stop}
          disabled={!playing}
          className="rounded-lg border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-40"
          style={selectStyle}
        >
          ■ {L('stop', 'Stop')}
        </button>
      </div>

      <CalculatorNote>
        {L(
          'note',
          '🔊 Start at low volume: a pure tone at the same SPL pushes harder than music. The slider is logarithmic, like hearing, so 20 Hz-20 kHz is equally adjustable everywhere. The AudioContext is created only when you press play — everything runs offline in your browser.',
        )}
      </CalculatorNote>
    </div>
  )
}
