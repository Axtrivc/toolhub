'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { DeckBoardCalculatorL10n } from '@/lib/i18n/tools-l10n/deck-board-calculator'

// ─────────────────────────────────────────────────────────────
// Deck Board Calculator(甲板:面积+板宽+间距 → 板数/线性英尺 + 托梁)
// 损耗固定 10%;托梁沿 deck length 按 OC 间距排布
// ─────────────────────────────────────────────────────────────
export const DeckBoardCalculatorClient = makeCalculatorClient({
  slug: 'deck-board-calculator',
  l10n: DeckBoardCalculatorL10n,
  urlState: true,
  presets: [
    { label: 'Platform 16×12', values: { length: '16', width: '12', boardLen: '16', joist: '16' } },
    { label: 'Small 10×10', values: { length: '10', width: '10', boardLen: '12', joist: '16' } },
    { label: 'Ground-level 20×14', values: { length: '20', width: '14', boardLen: '20', joist: '16' } },
  ],
  inputs: [
    { key: 'length', label: 'Deck length', suffix: 'ft', default: '16', slider: { min: 4, max: 200, step: 0.5 } },
    { key: 'width', label: 'Deck width', suffix: 'ft', default: '12', slider: { min: 4, max: 100, step: 0.5 } },
    { key: 'boardW', label: 'Board width', suffix: 'in', default: '5.5', slider: { min: 3.5, max: 12, step: 0.25 } },
    { key: 'gap', label: 'Gap between boards', suffix: 'in', default: '0.125', slider: { min: 0, max: 0.5, step: 0.0625 } },
    { key: 'boardLen', label: 'Stock board length', default: '16', options: [
      { label: '8 ft', value: '8' },
      { label: '12 ft', value: '12' },
      { label: '16 ft', value: '16' },
      { label: '20 ft', value: '20' },
    ]},
    { key: 'joist', label: 'Joist spacing (OC)', default: '16', options: [
      { label: '12 in', value: '12' },
      { label: '16 in', value: '16' },
      { label: '24 in', value: '24' },
    ]},
  ],
  outputs: [
    { key: 'boards', label: 'Decking boards', highlight: true, sublabel: '10% waste included' },
    { key: 'lineal', label: 'Linear feet of decking' },
    { key: 'joists', label: 'Joists' },
    { key: 'area', label: 'Deck area' },
  ],
  compute: (v, locale) => {
    const T = (k: string, fb: string) => tuiFromEntry(DeckBoardCalculatorL10n, locale, k, fb)
    const l = toNumStrict(v.length), w = toNumStrict(v.width)
    const boardW = toNumStrict(v.boardW)
    if (!(l > 0) || !(w > 0) || !(boardW > 0)) {
      return {
        boards: `⚠️ ${T('errDims', 'Enter valid deck and board dimensions')}`,
        lineal: '—', joists: '—', area: '—',
      }
    }
    const gap = Math.max(0, toNum(v.gap))
    const boardLen = toNum(v.boardLen) || 16
    const joistSp = toNum(v.joist) || 16
    const area = l * w
    // 每线性英尺覆盖宽度 =(板宽+缝)/12 ft;线材 = 面积 ÷ 覆盖宽度
    const lineal = (area * 12) / (boardW + gap)
    const boards = Math.ceil((lineal * 1.1) / boardLen)
    const joists = Math.ceil(l / (joistSp / 12)) + 1
    return {
      boards: `${fmtNum(boards, 0)} × ${boardLen} ft`,
      lineal: `${fmtNum(lineal, 0)} ft`,
      joists: fmtNum(joists, 0),
      area: `${fmtNum(area, 0)} ft²`,
    }
  },
  chart: { kind: 'compare', title: 'Board count by stock length' },
  compare: (v) => {
    const l = toNum(v.length), w = toNum(v.width), boardW = toNum(v.boardW)
    if (!(l > 0) || !(w > 0) || !(boardW > 0)) return null
    const gap = Math.max(0, toNum(v.gap))
    const lineal = ((l * w) * 12) / (boardW + gap)
    const boardsAt = (len: number) => Math.ceil((lineal * 1.1) / len)
    return {
      rows: [
        { label: '12 ft boards', segments: [{ label: 'Boards', value: boardsAt(12), color: 'var(--chart-coral)' }] },
        { label: '16 ft boards', segments: [{ label: 'Boards', value: boardsAt(16), color: 'var(--chart-teal)' }] },
        { label: '20 ft boards', segments: [{ label: 'Boards', value: boardsAt(20), color: 'var(--chart-amber)' }] },
      ],
      formatTotal: (n) => `${fmtNum(Math.round(n), 0)}`,
    }
  },
  note: '🪵 Gap pressure-treated lumber 1/8-1/4″ — it shrinks as it dries — and follow composite specs (often 3/16″+). 16″ OC joists suit most decking; 24″ OC only for boards perpendicular to joists.',
})
