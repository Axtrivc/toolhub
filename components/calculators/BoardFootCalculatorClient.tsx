'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, fmtUSD, toNum, toNumStrict } from '@/lib/format'
import { BoardFootCalculatorL10n } from '@/lib/i18n/tools-l10n/board-foot-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'board-foot-calculator': BoardFootCalculatorL10n })

// ── 板英尺计算器 ──
export const BoardFootCalculatorClient = makeCalculatorClient({
  slug: 'board-foot-calculator',
  l10n: BoardFootCalculatorL10n,
  inputs: [
    { key: 'thickness', label: 'Thickness', suffix: 'in', default: '1.5', slider: { min: 0.25, max: 8, step: 0.25 } },
    { key: 'width', label: 'Width', suffix: 'in', default: '5.5', slider: { min: 0.5, max: 24, step: 0.5 } },
    { key: 'length', label: 'Length', suffix: 'ft', default: '8', slider: { min: 1, max: 24, step: 0.5 } },
    { key: 'qty', label: 'Pieces', default: '10', slider: { min: 1, max: 200, step: 1 } },
    { key: 'price', label: 'Price per board foot', suffix: '$', default: '6.5', slider: { min: 1, max: 30, step: 0.5 } },
  ],
  outputs: [
    { key: 'boardFeet', label: 'Total board feet', highlight: true },
    { key: 'perPiece', label: 'Board feet per piece' },
    { key: 'totalCost', label: 'Order cost' },
    { key: 'perPieceCost', label: 'Cost per piece' },
  ],
  compute: (v, locale) => {
    const t = toNumStrict(v.thickness)
    const w = toNumStrict(v.width)
    const l = toNumStrict(v.length)
    const qty = toNum(v.qty)
    const price = toNum(v.price)
    if (isNaN(t) || isNaN(w) || isNaN(l) || t <= 0 || w <= 0 || l <= 0 || qty <= 0 || price < 0) {
      return {
        boardFeet: `⚠️ ${tui('board-foot-calculator', locale, 'errPositive', 'Enter positive dimensions and piece count')}`,
        perPiece: '—', totalCost: '—', perPieceCost: '—',
      }
    }
    const bf = (t * w * l) / 12
    const total = bf * Math.max(1, Math.round(qty))
    return {
      boardFeet: `${fmtNum(total, 1)} board ft`,
      perPiece: `${fmtNum(bf, 2)} board ft`,
      totalCost: fmtUSD(total * price),
      perPieceCost: fmtUSD(bf * price),
    }
  },
  sample: { thickness: '1.5', width: '5.5', length: '8', qty: '10', price: '6.5' },
  presets: [
    { label: '2×6 × 8 ft studs (actual)', values: { thickness: '1.5', width: '5.5', length: '8', qty: '10', price: '6.5' } },
    { label: '2×4 × 10 ft studs (actual)', values: { thickness: '1.5', width: '3.5', length: '10', qty: '20', price: '5.5' } },
    { label: '4/4 × 8 in × 12 ft hardwood', values: { thickness: '1', width: '8', length: '12', qty: '5', price: '12' } },
  ],
  note: "🪵 Nominal vs actual: a finished \"2×6\" measures 1.5 in × 5.5 in — that difference is ~23% of the volume. Sawmills quote per board foot (BDFT) or per MBF (1,000 bf); this tool's math is the industry T×W×(L÷12).",
})
