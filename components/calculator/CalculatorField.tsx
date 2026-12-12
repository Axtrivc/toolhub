'use client'

// Micro-interactions in this file: Adapted from guanmo-ai/ui-moments (MIT). See THIRD_PARTY_NOTICES.md.

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion } from '@/components/motion/useReducedMotion'
import { RollingValue } from '@/components/motion/RollingValue'

/**
 * 结果数字 tween:值变化时旧值→新值平滑滚动(约 400ms easeOut)。
 * - 只在「数值型字符串」上启用($/%/千分位自动拆解保留);文本/错误串直出;
 * - SSR/首帧直接渲染终值(不做 0→N 开场动画,水合安全);
 * - reduced-motion 直接切换,无动画。
 */
export function AnimatedNumber({ value }: { value: ReactNode }) {
  const reduceMotion = useReducedMotion()
  const [display, setDisplay] = useState<string | null>(null)
  const prevNumRef = useRef<number | null>(null)

  const text = typeof value === 'string' ? value : null
  // 拆解 "$1,234.56%" → prefix=$ num=1234.56 suffix=% decimals=2
  const parsed =
    text !== null
      ? (() => {
          const m = text.match(/^([^\d+.\-]*)([+-]?[\d,]*\.?\d+(?:,\d{1,2})?)(.*)$/)
          if (!m) return null
          const body = m[2]
          const dot = body.lastIndexOf('.')
          const comma = body.lastIndexOf(',')
          let num: number
          let decimals: number
          if (comma !== -1 && (dot === -1 ? body.length - comma - 1 !== 3 : comma > dot)) {
            // 小数逗号格式(de/es,如 "643,22 $"、"1.234,56"):点当千分位剔除、
            // 逗号作小数点,避免 tween 起点被放大三个数量级再跳回;
            // 无点且逗号后恰 3 位(如 "$1,200")仍是 en-US 千分位,走原逻辑
            num = parseFloat(body.replace(/\./g, '').replace(/,/g, '.'))
            decimals = body.length - comma - 1
          } else {
            num = parseFloat(body.replace(/,/g, ''))
            const decMatch = body.split('.')[1]
            decimals = decMatch ? decMatch.length : 0
          }
          if (!Number.isFinite(num)) return null
          return { prefix: m[1], num, suffix: m[3], decimals }
        })()
      : null

  useEffect(() => {
    if (!parsed || reduceMotion) {
      prevNumRef.current = parsed?.num ?? null
      setDisplay(null)
      return
    }
    const from = prevNumRef.current
    prevNumRef.current = parsed.num
    if (from === null || from === parsed.num) {
      setDisplay(null)
      return
    }
    const start = performance.now()
    const dur = 400
    let raf = 0
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / dur)
      const eased = 1 - Math.pow(1 - k, 3)
      const cur = from + (parsed.num - from) * eased
      setDisplay(
        `${parsed.prefix}${cur.toLocaleString('en-US', {
          minimumFractionDigits: parsed.decimals,
          maximumFractionDigits: parsed.decimals,
        })}${parsed.suffix}`,
      )
      if (k < 1) raf = requestAnimationFrame(step)
      else setDisplay(null) // 终帧回到原串(与 compute 输出完全一致)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, reduceMotion])

  if (text === null) return <>{value}</>
  if (display !== null) return <span className="tabular-nums">{display}</span>
  return <span className="tabular-nums">{text}</span>
}

/**
 * 计算器通用 UI 组件库 - 主题感知(用 CSS 变量)
 */

export function CalculatorField({
  label,
  value,
  onChange,
  type = 'number',
  placeholder,
  suffix,
  id,
  step = 'any',
  inputMode,
  errorId,
}: {
  errorId?: string
  label: string
  value: string
  onChange: (v: string) => void
  type?: 'number' | 'text' | 'date' | 'password'
  placeholder?: string
  suffix?: string
  id: string
  step?: string
  /** 移动端键盘选择:type="text" 接纯数值时可传 "decimal"/"numeric";
   *  列表/混合语境不传,保持全键盘。number/date 自带键盘无需设置。 */
  inputMode?: 'decimal' | 'numeric' | 'text' | 'email' | 'tel' | 'url'
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
        {label}
      </label>
      <div className="moment-field relative" data-invalid={errorId ? '' : undefined}>
        <input
          aria-invalid={errorId ? true : undefined}
          aria-describedby={errorId}
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          step={step}
          inputMode={inputMode}
          // password → 掩码显示 + 防 WebView 凭据自动填充/拼写纠错(防肩窥,
          // 密钥类输入不加 spellCheck 红线);其余类型维持 autoComplete="off"
          autoComplete={type === 'password' ? 'new-password' : 'off'}
          spellCheck={type === 'password' ? false : undefined}
          className={`h-10 w-full rounded-lg border px-3 outline-none transition-colors ${suffix ? 'pr-16' : ''}`}
          style={{
            borderColor: 'rgb(var(--border))',
            backgroundColor: 'rgb(var(--bg-card))',
            color: 'rgb(var(--text))',
          }}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: 'rgb(var(--text-subtle))' }}>
            {suffix}
          </span>
        )}
      </div>
    </div>
  )
}

/**
 * 数值字段 + 滑杆双向绑定(工厂 FieldDef.slider 声明后渲染)。
 * - 拖杆 → 数字框同步为步进值(按 step 小数位取整,避免 0.05 步进的浮点尾差);
 * - 数字框输入超出范围 → 滑杆仅 clamp 显示位置,不回写不阻止;
 * - 空/非数字输入 → 滑杆回到 min 位置显示;
 * - iOS 风格值气泡:滑杆聚焦/拖动期间,thumb 上方浮出当前值胶囊
 *   (pointerdown/focus 显示、pointerup/blur 隐藏;SSR 首帧不显示,水合安全)。
 */
export function CalculatorSliderField({
  min,
  max,
  step,
  stops,
  ...field
}: {
  min: number
  max: number
  step: number
  /** Show the native step positions as notches. False always keeps a plain track. */
  stops?: boolean
  errorId?: string
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  suffix?: string
  id: string
}) {
  const parsed = parseFloat(field.value)
  const safe = Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : min
  // Native step remains the source of truth for drag, arrow keys and AT.
  // Do not round the paired text field, even if it falls between stops.
  const steps = (max - min) / step
  const showStops = stops ?? (Number.isInteger(step) && steps <= 12)
  const notched = showStops && Number.isInteger(steps) && steps >= 2 && steps <= 24
  const index = notched ? Math.round((safe - min) / step) : 0
  const thumb = notched ? min + index * step : safe
  const pct = max > min ? ((thumb - min) / (max - min)) * 100 : 0
  const decimals = (String(step).split('.')[1] ?? '').length
  const [bubble, setBubble] = useState(false)

  const thumbWidth = notched ? 'var(--notch-thumb)' : '16px'
  const bubbleLeft = `calc(${pct}% + ${0.5 - pct / 100} * ${thumbWidth})`
  const bubbleText = `${thumb.toFixed(decimals)}${field.suffix ? ` ${field.suffix}` : ''}`

  return (
    <div className={notched ? 'moment-stepped relative self-start' : 'relative'}>
      <CalculatorField {...field} type="number" />
      {notched && (
        <span className="moment-notches" aria-hidden="true">
          <span className="moment-notch-fill" style={{ transform: `scaleX(${index / steps})` }} />
          {Array.from({ length: steps + 1 }, (_, i) => (
            <i key={i} data-filled={i <= index ? '' : undefined} data-on={i === index ? '' : undefined} />
          ))}
        </span>
      )}
      <input
        type="range"
        className="calc-slider"
        min={min}
        max={max}
        step={step}
        value={thumb}
        aria-valuetext={notched ? bubbleText : undefined}
        aria-label={field.label}
        onChange={(e) => field.onChange(String(Number((Number(e.target.value)).toFixed(decimals))))}
        onPointerDown={() => setBubble(true)}
        onPointerUp={() => setBubble(false)}
        onPointerCancel={() => setBubble(false)}
        onFocus={() => setBubble(true)}
        onBlur={() => setBubble(false)}
        style={notched ? undefined : {
          /* 只设 image 长hand:globals.css 触屏规则用 background-size/position
             把这条渐变压成 32px 命中区中央的 6px 视觉轨道(简写会把它们重置掉) */
          backgroundImage: `linear-gradient(to right, rgb(var(--primary)) ${pct}%, rgb(var(--slider-track)) ${pct}%)`,
        }}
      />
      {bubble && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 z-10 -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium"
          style={{
            left: notched ? `clamp(2rem, ${bubbleLeft}, 100% - 2rem)` : bubbleLeft,
            backgroundColor: 'rgb(var(--primary))',
            color: '#fff',
          }}
        >
          {bubbleText}
        </div>
      )}
    </div>
  )
}

export function ResultCard({
  label,
  value,
  sublabel,
  highlight = false,
  error = false,
}: {
  label: string
  value: ReactNode
  sublabel?: string
  highlight?: boolean
  /** 错误态(⚠️):红色卡片,不用主色渐变,且不做数字滚动动画 */
  error?: boolean
}) {
  // 长数值(如西语 "32.100,00 US$" 13 字符)在 2.5rem 下会把卡片撑满断行:
  // 字符串值超过 12 字符时降一档字号,宁可小一点也不要把金额断成两行;
  // 非字符串值(节点)保持原字号
  const longValue = typeof value === 'string' && value.length > 12
  return (
    // 高亮态:主色梯度淡底(from-primary/5 → to-primary/10)+ 主色细描边 +
    // 渐变大字号数字(text-primary,暗色主题自动切换为 blue-400);
    // 错误态:红色淡底 + 红色文字(走 CSS 变量,暗色自动适配)。
    // role=status + aria-live:数值变化时屏幕阅读器播报(仅结果容器,输入不加)。
    <div
      role="status"
      aria-live="polite"
      className={`tool-result min-w-0 rounded-xl border p-5 sm:p-6 ${
        error
          ? 'border-red-300/50 bg-red-50/70 dark:border-red-800/40 dark:bg-red-950/30'
          : highlight
            ? 'border-transparent bg-surface-dark text-on-dark'
            : 'border-hairline bg-canvas text-ink'
      }`}
    >
      <div className={`text-xs font-medium uppercase tracking-[1.5px] ${highlight && !error ? 'text-on-dark-soft' : 'text-body'}`}>
        {label}
      </div>
      <div className={error ? 'mt-2 text-base font-medium' : `mt-2 break-words font-serif font-normal leading-[1.1] tracking-[-0.8px] ${longValue ? 'text-[1.6rem] sm:text-[1.9rem]' : 'text-[2rem] sm:text-[2.5rem]'}`}>
        {/* 全部分支等宽数字(值变化不抖动);error 文案串混排数字同样受益。
            权威结果直出终值不走 AnimatedNumber:避免 ~400ms tween 期间出现
            可复制的动画中间值(AnimatedNumber 仍供装饰性统计条使用)。
            字符串结果走 RollingValue(odometer roll,adapted from
            guanmo-ai/ui-moments, MIT):DOM 始终是终值,仅变化的数位做滚入动画 */}
        <span className={`tabular-nums${error ? ' text-red-600 dark:text-red-400' : ''}`}>
          {typeof value === 'string' && !error ? <RollingValue text={value} /> : value}
        </span>
      </div>
      {sublabel && <div className={`mt-2 text-[13px] ${highlight && !error ? 'text-on-dark-soft' : 'text-body'}`}>{sublabel}</div>}
    </div>
  )
}

export function CalculatorShell({
  inputs,
  results,
  children,
}: {
  inputs: ReactNode
  results: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="space-y-6">
      <div
        className="grid grid-cols-1 gap-5 rounded-xl p-4 sm:grid-cols-2 sm:p-6"
        style={{ backgroundColor: 'rgb(var(--surface-soft))' }}
      >
        {inputs}
      </div>
      {results}
      {children}
    </div>
  )
}

export function CalculatorNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-md p-3 text-xs" style={{ backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text-subtle))' }}>
      {children}
    </p>
  )
}
