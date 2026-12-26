'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { FenceCalculatorL10n } from '@/lib/i18n/tools-l10n/fence-calculator'

// ─────────────────────────────────────────────────────────────
// Fence Calculator(栅栏:周长+桩距 → 桩/栏板/横杆 + 桩洞混凝土)
// ─────────────────────────────────────────────────────────────
export const FenceCalculatorClient = makeCalculatorClient({
  slug: 'fence-calculator',
  l10n: FenceCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Privacy 100 ft, 8 ft posts', values: { length: '100', spacing: '8', style: 'privacy' } },
    { label: 'Post-and-rail 200 ft', values: { length: '200', spacing: '10', style: 'rail' } },
    { label: 'Tight 6 ft posts', values: { length: '100', spacing: '6', style: 'privacy' } },
  ],
  inputs: [
    { key: 'length', label: 'Fence length', suffix: 'ft', default: '100', slider: { min: 5, max: 1000, step: 5 } },
    { key: 'spacing', label: 'Post spacing', default: '8', options: [
      { label: '4 ft', value: '4' },
      { label: '6 ft', value: '6' },
      { label: '8 ft', value: '8' },
      { label: '10 ft', value: '10' },
    ]},
    { key: 'style', label: 'Fence style', default: 'privacy', options: [
      { label: 'Privacy (pickets)', value: 'privacy' },
      { label: 'Post-and-rail', value: 'rail' },
    ]},
    { key: 'picketW', label: 'Picket width', suffix: 'in', default: '5.5', visibleIf: (v) => v.style !== 'rail', slider: { min: 3.5, max: 12, step: 0.25 } },
    { key: 'gap', label: 'Gap between pickets', suffix: 'in', default: '0', visibleIf: (v) => v.style !== 'rail', slider: { min: 0, max: 2, step: 0.125 } },
    { key: 'holeD', label: 'Post hole diameter', suffix: 'in', default: '10', slider: { min: 6, max: 18, step: 1 } },
    { key: 'holeDepth', label: 'Post hole depth', suffix: 'in', default: '24', slider: { min: 12, max: 48, step: 1 } },
  ],
  outputs: [
    { key: 'posts', label: 'Posts', highlight: true },
    { key: 'sections', label: 'Sections' },
    { key: 'pickets', label: 'Pickets (privacy)' },
    { key: 'rails', label: 'Rails' },
    { key: 'bags', label: 'Concrete for holes', sublabel: '80 lb bags' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tuiFromEntry(FenceCalculatorL10n, locale, k, fb)
    const len = toNumStrict(v.length)
    const spacing = toNum(v.spacing)
    if (!(len > 0) || !(spacing > 0)) {
      return {
        posts: `⚠️ ${T('errDims', 'Enter a valid fence length and spacing')}`,
        sections: '—', pickets: '—', rails: '—', bags: '—',
      }
    }
    const isPrivacy = v.style !== 'rail'
    const posts = Math.ceil(len / spacing) + 1
    const sections = posts - 1
    const picketW = Math.max(0.5, toNum(v.picketW))
    const gap = Math.max(0, toNum(v.gap))
    const pickets = Math.ceil((len * 12) / (picketW + gap))
    const rails = sections * (isPrivacy ? 2 : 3)
    const holeD = Math.max(1, toNum(v.holeD))
    const holeDepth = Math.max(1, toNum(v.holeDepth))
    const holeFt3 = Math.PI * (holeD / 24) ** 2 * (holeDepth / 12)
    const bags = Math.ceil((posts * holeFt3) / 0.6)
    return {
      posts: fmtNum(posts, 0),
      sections: fmtNum(sections, 0),
      pickets: isPrivacy ? fmtNum(pickets, 0) : T('notApplicable', 'n/a for rail fence'),
      rails: fmtNum(rails, 0),
      bags: fmtNum(bags, 0),
    }
  },
  chart: { kind: 'compare', title: 'Post count by spacing' },
  compare: (v) => {
    const len = toNum(v.length)
    if (!(len > 0)) return null
    const postsAt = (s: number) => Math.ceil(len / s) + 1
    return {
      rows: [
        { label: '6 ft spacing', segments: [{ label: 'Posts', value: postsAt(6), color: 'var(--chart-coral)' }] },
        { label: '8 ft spacing', segments: [{ label: 'Posts', value: postsAt(8), color: 'var(--chart-teal)' }] },
        { label: '10 ft spacing', segments: [{ label: 'Posts', value: postsAt(10), color: 'var(--chart-amber)' }] },
      ],
      formatTotal: (n) => `${fmtNum(Math.round(n), 0)}`,
    }
  },
  note: '🪵 Set posts to one-third their height and below the local frost line — a 10″×24″ hole takes nearly two 80-lb bags. Pickets shrink: butted cedar now is a spaced fence later.',
})
