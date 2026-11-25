'use client'

import { useMemo, useState } from 'react'
import { CalculatorField, ResultCard, CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { LoadSampleButton } from '../LoadSampleButton'
import { fmtNum, toNumStrict } from '@/lib/format'
import { useApp } from '@/components/providers/AppProviders'
import { getCalculatorSample } from '@/lib/tool-samples'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { CookingConverterL10n } from '@/lib/i18n/tools-l10n/cooking-converter'

const tui = makeRegistryTui({ 'cooking-converter': CookingConverterL10n })

// ── 烹饪计量换算(按食材密度)──
/** 常见食材密度表:g per US cup。来源:USDA 与主流烘焙参考的平均值。 */
const INGREDIENT_DENSITY: Record<string, { label: string; gPerCup: number }> = {
  'flour': { label: 'All-purpose flour', gPerCup: 120 },
  'bread-flour': { label: 'Bread flour', gPerCup: 127 },
  'cake-flour': { label: 'Cake flour', gPerCup: 114 },
  'whole-wheat': { label: 'Whole wheat flour', gPerCup: 113 },
  'sugar': { label: 'Granulated sugar', gPerCup: 200 },
  'brown-sugar': { label: 'Brown sugar (packed)', gPerCup: 213 },
  'powdered-sugar': { label: 'Powdered sugar', gPerCup: 120 },
  'butter': { label: 'Butter', gPerCup: 227 },
  'oil': { label: 'Vegetable oil', gPerCup: 218 },
  'milk': { label: 'Milk', gPerCup: 240 },
  'water': { label: 'Water', gPerCup: 237 },
  'honey': { label: 'Honey', gPerCup: 340 },
  'rice-cooked': { label: 'Cooked rice', gPerCup: 195 },
  'rice-uncooked': { label: 'Uncooked rice', gPerCup: 185 },
  'rolled-oats': { label: 'Rolled oats', gPerCup: 90 },
  'cocoa': { label: 'Cocoa powder', gPerCup: 100 },
  'chocolate-chips': { label: 'Chocolate chips', gPerCup: 170 },
  'almond-flour': { label: 'Almond flour', gPerCup: 96 },
  'yogurt': { label: 'Yogurt', gPerCup: 245 },
  'peanut-butter': { label: 'Peanut butter', gPerCup: 258 },
}

const VOLUME_TO_CUP: Record<string, { label: string; cups: number }> = {
  cup: { label: 'Cups (US)', cups: 1 },
  tbsp: { label: 'Tablespoons', cups: 1 / 16 },
  tsp: { label: 'Teaspoons', cups: 1 / 48 },
  'fluid-oz': { label: 'Fluid ounces', cups: 1 / 8 },
  ml: { label: 'Milliliters', cups: 1 / 236.5882365 }, // 1 US cup = 236.5882365 ml（修复前写成 236.588/240，量纲反了）
  g: { label: 'Grams', cups: -1 }, // 走重量路径
  oz: { label: 'Ounces (weight)', cups: -2 },
}

export function CookingConverterClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('cooking-converter', locale, key, fb)
  const [amount, setAmount] = useState('2')
  const [fromUnit, setFromUnit] = useState('cup')
  const [ingredient, setIngredient] = useState('flour')
  const sample = getCalculatorSample('cooking-converter')

  const loadSample = () => {
    if (!sample) return
    setAmount(sample.amount)
    setFromUnit(sample.from)
    setIngredient(sample.ingredient)
  }

  const result = useMemo(() => {
    // 严格解析:空串/非法输入显式判 NaN(结果显示 '—'),而不是被 toNum 折叠成 0
    // 渲染出「0 g · 0 cups」;负数分量对烹饪无意义,同样按无效处理
    const amt = toNumStrict(amount)
    const ing = INGREDIENT_DENSITY[ingredient]
    const from = VOLUME_TO_CUP[fromUnit]
    if (!ing || !from || isNaN(amt) || amt < 0) return null
    // 统一先转成克:体积单位 × 杯重;重量单位直读
    let grams: number
    if (from.cups === -1) grams = amt
    else if (from.cups === -2) grams = amt * 28.349523125
    else grams = amt * from.cups * ing.gPerCup
    const cups = grams / ing.gPerCup
    return {
      grams,
      oz: grams / 28.349523125,
      cups,
      tbsp: cups * 16,
      tsp: cups * 48,
    }
  }, [amount, fromUnit, ingredient])

  const selStyle = { borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }

  const summaryText = result
    ? `${fmtNum(result.grams, 1)} g | ${fmtNum(result.oz, 2)} oz | ${fmtNum(result.cups, 2)} cups`
    : ''

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold" style={{ color: 'rgb(var(--text-muted))' }}>{L('convert', 'Convert')}</span>
        {sample && <LoadSampleButton onLoad={loadSample} />}
      </div>
      <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-3" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
        <CalculatorField id="cook-amount" type="text" inputMode="decimal" label={L('amount', 'Amount')} value={amount} onChange={setAmount} placeholder="2" />
        <div>
          <label htmlFor="cook-from" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('unit', 'Unit')}</label>
          <select id="cook-from" value={fromUnit} onChange={(e) => setFromUnit(e.target.value)}
            className="w-full rounded-lg border p-3 shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200" style={selStyle}>
            {/* unit.<key> / ing.<key> 缺 l10n 时回退英文 label(键名与 volume-converter 的 unit.* 先例一致) */}
            {Object.entries(VOLUME_TO_CUP).map(([k, v]) => <option key={k} value={k}>{L(`unit.${k}`, v.label)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="cook-ing" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('ingredient', 'Ingredient')}</label>
          <select id="cook-ing" value={ingredient} onChange={(e) => setIngredient(e.target.value)}
            className="w-full rounded-lg border p-3 shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200" style={selStyle}>
            {Object.entries(INGREDIENT_DENSITY).map(([k, v]) => <option key={k} value={k}>{L(`ing.${k}`, v.label)}</option>)}
          </select>
          {/* B2/E1 引导:选中食材的克/杯密度直接亮出来——解释「为什么换食材结果会变」,
              也让下拉本身可被信任(与 note 的 USDA 口径互相印证) */}
          <span className="mt-1 block text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
            {INGREDIENT_DENSITY[ingredient].gPerCup.toLocaleString('en-US')} {L('gPerCup', 'g per US cup')}
          </span>
        </div>
      </div>

      <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ResultCard label={L('weight', 'Weight')} highlight
          value={result ? `${fmtNum(result.grams, 1)} g · ${fmtNum(result.oz, 2)} oz` : '—'} />
        <ResultCard label={L('volume', 'Volume (US)')}
          value={result ? `${fmtNum(result.cups, 2)} cups · ${fmtNum(result.tbsp, 1)} tbsp · ${fmtNum(result.tsp, 1)} tsp` : '—'} />
      </div>

      <ResultActions summary={summaryText} filename="cooking-conversion.txt" downloadContent={summaryText} copyLabel={L('copySummary', 'Copy Summary')} />

      <CalculatorNote>
        {L('note', '🧁 Volume-to-weight depends on how densely you fill the cup (sifted vs spooned flour differs ~20%). We use standard spoon-and-level averages; a kitchen scale always wins.')}
      </CalculatorNote>
    </div>
  )
}
