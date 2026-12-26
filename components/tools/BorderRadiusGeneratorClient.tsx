'use client'

import { useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { BorderRadiusGeneratorL10n } from '@/lib/i18n/tools-l10n/border-radius-generator'
import { CalculatorField } from '@/components/calculator/CalculatorField'

const tui = makeRegistryTui({ 'border-radius-generator': BorderRadiusGeneratorL10n })

// ══════════════════════ 📐 Border Radius Generator ══════════════════════

const BR_PRESETS = [
  // [label key, tl, tr, br, bl, unit, elliptical, vtl, vtr, vbr, vbl]
  { key: 'presetCard', tl: '12', tr: '12', br: '12', bl: '12', unit: 'px', ell: false },
  { key: 'presetPill', tl: '999', tr: '999', br: '999', bl: '999', unit: 'px', ell: false },
  { key: 'presetSquircle', tl: '28%', tr: '28%', br: '28%', bl: '28%', unit: '%', ell: false },
  { key: 'presetLeaf', tl: '0', tr: '50%', br: '0', bl: '50%', unit: '%', ell: false },
  { key: 'presetBlob', tl: '30%', tr: '70%', br: '70%', bl: '30%', unit: '%', ell: true, vtl: '30%', vtr: '30%', vbr: '70%', vbl: '70%' },
  { key: 'presetTicket', tl: '12px', tr: '12px', br: '12px', bl: '12px', unit: 'px', ell: true, vtl: '48px', vtr: '4px', vbr: '48px', vbl: '4px' },
] as const

/**
 * 4 值 → CSS 简写:全等 → 1 值;a==c && b==d → 2 值;b==d → 3 值;否则 4 值。
 * 独立作用在水平组与垂直组上,椭圆斜杠语法两组分别折叠。
 */
function collapse4(a: string, b: string, c: string, d: string): string[] {
  if (a === b && b === c && c === d) return [a]
  if (a === c && b === d) return [a, b]
  if (b === d) return [a, b, c]
  return [a, b, c, d]
}

/**
 * 数值文本框清洗:只留数字与「第一个」小数点,孤立 '.' 归空。
 * 旧正则 [^0-9.] 放行 '1.2.3' / '...',会原样拼进可复制 CSS(border-radius: 1.2.3px),
 * 而滑杆 Number()→NaN→0 静默归零,用户看不出输出已非法。
 */
function sanitizeRadiusNum(v: string): string {
  let s = v.replace(/[^0-9.]/g, '')
  const first = s.indexOf('.')
  if (first !== -1) s = s.slice(0, first + 1) + s.slice(first + 1).replace(/\./g, '')
  if (s === '.') s = ''
  return s
}

export function BorderRadiusGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('border-radius-generator', locale, key, fb)

  const [unit, setUnit] = useState<'px' | '%'>('px')
  const [linkAll, setLinkAll] = useState(true)
  const [elliptical, setElliptical] = useState(false)
  const [tl, setTl] = useState('16')
  const [tr, setTr] = useState('16')
  const [br, setBr] = useState('16')
  const [bl, setBl] = useState('16')
  const [vtl, setVtl] = useState('8')
  const [vtr, setVtr] = useState('8')
  const [vbr, setVbr] = useState('8')
  const [vbl, setVbl] = useState('8')

  const maxSlider = unit === 'px' ? 150 : 100

  const setH = (setter: (v: string) => void, v: string) => {
    const clean = sanitizeRadiusNum(v)
    setter(clean)
    if (linkAll) { setTl(clean); setTr(clean); setBr(clean); setBl(clean) }
  }
  const setV = (setter: (v: string) => void, v: string) => {
    const clean = sanitizeRadiusNum(v)
    setter(clean)
    if (linkAll) { setVtl(clean); setVtr(clean); setVbr(clean); setVbl(clean) }
  }

  const h = [tl, tr, br, bl]
  const v = [vtl, vtr, vbr, vbl]
  // 输出再过一道 Number():状态允许 '1.' 这类输入中间态,但 CSS 里必须是无歧义数字
  const withUnit = (vals: string[]) => vals.map((x) => `${Number.isFinite(Number(x)) ? String(Number(x)) : 0}${unit}`)
  const [htl, htr, hbr, hbl] = withUnit(h)
  const [vtlu, vtru, vbru, vblu] = withUnit(v)
  const hCss = collapse4(htl, htr, hbr, hbl)
  const vCss = collapse4(vtlu, vtru, vbru, vblu)
  // 椭圆且两组完全一致 → 可退化为单值;否则水平 / 垂直(斜杠语法)
  const css =
    !elliptical
      ? `border-radius: ${hCss.join(' ')};`
      : hCss.length === 1 && vCss.length === 1 && hCss[0] === vCss[0]
        ? `border-radius: ${hCss[0]};`
        : `border-radius: ${hCss.join(' ')} / ${vCss.join(' ')};`
  const previewRadius = css.replace(/^border-radius: |;$/g, '')

  const applyPreset = (p: (typeof BR_PRESETS)[number]) => {
    // 只留数字与小数点:预设值里带的 'px'/'%' 后缀一律剥掉,
    // 单位由 setUnit 统一追加 —— 否则 '30%' 会拼成 '30%%'(滑杆也会 NaN 归零)
    const strip = (x: string) => x.replace(/[^0-9.]/g, '')
    const hasPct = [p.tl, p.tr, p.br, p.bl].some((x) => x.includes('%'))
    setUnit(hasPct ? '%' : 'px')
    setElliptical(p.ell)
    if (p.key === 'presetBlob') setLinkAll(false)
    setTl(strip(p.tl)); setTr(strip(p.tr)); setBr(strip(p.br)); setBl(strip(p.bl))
    const v0 = 'vtl' in p ? strip(p.vtl) : '8'
    const v1 = 'vtr' in p ? strip(p.vtr) : '8'
    const v2 = 'vbr' in p ? strip(p.vbr) : '8'
    const v3 = 'vbl' in p ? strip(p.vbl) : '8'
    setVtl(v0); setVtr(v1); setVbr(v2); setVbl(v3)
  }

  const sliderRow = (
    id: string, label: string, value: string, setter: (v: string) => void, isVertical: boolean,
  ) => (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-xs font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{label}</label>
        <input
          id={`${id}-num`}
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => (isVertical ? setV(setter, e.target.value) : setH(setter, e.target.value))}
          className="w-16 rounded-md border px-2 py-1 text-right font-mono text-xs"
          style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
        />
      </div>
      <input id={id} type="range" min={0} max={maxSlider} step={1} value={Math.min(Number(value) || 0, maxSlider)}
        onChange={(e) => (isVertical ? setV(setter, e.target.value) : setH(setter, e.target.value))}
        className="w-full accent-brand-600" />
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* 联动预览 */}
        <div className="flex flex-col gap-3">
          <span className="text-xs font-medium uppercase tracking-wide" style={{ color: 'rgb(var(--text-subtle))' }}>{L('preview', 'Live preview')}</span>
          <div className="flex flex-1 items-center justify-center rounded-xl border p-8" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))' }}>
            <div
              className="h-36 w-full max-w-[260px] border-2 shadow-inner"
              style={{ borderRadius: previewRadius, backgroundColor: 'rgb(var(--primary) / 0.85)', borderColor: 'rgb(var(--primary))' }}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {BR_PRESETS.map((p) => (
              <button key={p.key} type="button" onClick={() => applyPreset(p)}
                className="rounded-full border px-3 py-1 text-xs font-medium transition hover:bg-slate-50 dark:hover:bg-slate-800"
                style={{ borderColor: 'rgb(var(--border-strong))', color: 'rgb(var(--text-muted))' }}>
                {L(p.key, p.key.replace('preset', ''))}
              </button>
            ))}
          </div>
        </div>

        {/* 控制 */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm" style={{ color: 'rgb(var(--text))' }}>
              <input type="checkbox" checked={linkAll} onChange={(e) => { const on = e.target.checked; setLinkAll(on); if (on) { setTr(tl); setBr(tl); setBl(tl) } }}
                className="h-4 w-4 accent-blue-600" />
              {L('linkAll', 'Link all corners')}
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm" style={{ color: 'rgb(var(--text))' }}>
              <input type="checkbox" checked={elliptical} onChange={(e) => setElliptical(e.target.checked)} className="h-4 w-4 accent-blue-600" />
              {L('elliptical', 'Elliptical (/)')}
            </label>
            <div className="ml-auto flex overflow-hidden rounded-lg border" style={{ borderColor: 'rgb(var(--border-strong))' }}>
              {(['px', '%'] as const).map((u) => (
                <button key={u} type="button" onClick={() => setUnit(u)} aria-pressed={unit === u}
                  className={`px-3 py-1.5 text-xs font-semibold ${unit === u ? 'bg-brand-600 text-white' : ''}`}
                  style={unit === u ? undefined : { color: 'rgb(var(--text-muted))' }}>{u}</button>
              ))}
            </div>
          </div>

          {elliptical && <p className="text-xs font-medium" style={{ color: 'rgb(var(--text-subtle))' }}>{L('horizontal', 'Horizontal radii')}</p>}
          {/* linkAll 时只有一条滑杆,单列铺满整行——放进 2 列网格会只占左格,移动端右半留白 */}
          <div className={`grid gap-3 ${linkAll ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {linkAll
              ? sliderRow('br-tl', L('allCorners', 'All corners'), tl, setTl, false)
              : <>
                {sliderRow('br-tl', L('tl', 'Top left'), tl, setTl, false)}
                {sliderRow('br-tr', L('tr', 'Top right'), tr, setTr, false)}
                {sliderRow('br-br', L('br', 'Bottom right'), br, setBr, false)}
                {sliderRow('br-bl', L('bl', 'Bottom left'), bl, setBl, false)}
              </>}
          </div>

          {elliptical && (
            <>
              <p className="text-xs font-medium" style={{ color: 'rgb(var(--text-subtle))' }}>{L('vertical', 'Vertical radii')}</p>
              <div className={`grid gap-3 ${linkAll ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {linkAll
                  ? sliderRow('br-vtl', L('allCornersV', 'All corners'), vtl, setVtl, true)
                  : <>
                    {sliderRow('br-vtl', L('tl', 'Top left'), vtl, setVtl, true)}
                    {sliderRow('br-vtr', L('tr', 'Top right'), vtr, setVtr, true)}
                    {sliderRow('br-vbr', L('br', 'Bottom right'), vbr, setVbr, true)}
                    {sliderRow('br-vbl', L('bl', 'Bottom left'), vbl, setVbl, true)}
                  </>}
              </div>
            </>
          )}
        </div>
      </div>

      {/* CSS 输出 */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>CSS</span>
          <CopyButton value={css} label={L('copyCss', 'Copy CSS')} />
        </div>
        <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-sm" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-subtle))', color: 'rgb(var(--text))' }}>{css}</pre>
      </div>
      <CalculatorNote>{L('note', '📐 Corner order is clockwise from top left: TL TR BR BL. The elliptical form takes horizontal / vertical radii separated by a slash — 50% / 50% with equal pairs renders a perfect ellipse. Percentages reference the box side they sit on, which is why blobs survive resizing better than pixel values.')}</CalculatorNote>
    </div>
  )
}
