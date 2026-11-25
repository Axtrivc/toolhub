'use client'

import { makeUnitConverter } from '../calculators/makeUnitConverter'
import { fuelEconomyConverterL10n } from '@/lib/i18n/tools-l10n/fuel-economy-converter'

// ── 燃油经济性(MPG vs L/100km vs km/L)──
// 基准单位 = US mpg(等效):1 US mpg = 235.215 / 1 L/100km。
// L/100km 与 mpg 是倒数关系(L/100km = 235.215 ÷ mpg),
// 不能用线性 factor,故对 l100km 单位配置自定义 toBase/fromBase 钩子。
// km/L 与 mpg 同为「距离/体积」,是线性关系:1 km/L = 3.785411784/1.609344 ≈ 2.3521458 US mpg。
// UK mpg → US mpg:1 UK gallon = 1.20095 US gallon,故 x mpg(UK) = x*0.83267418 mpg(US)。
// v ≤ 0(含空输入 toNum=0)无物理意义:倒数关系下 0 → Infinity、负数 → 负油耗。
// 工厂不支持逐工具校验,故在每个 toBase 入口统一拦截为 NaN → 结果区显示「—」,note 提示需为正数。
const KML_TO_MPG = 3.785411784 / 1.609344

// ≈ 2.3521458
const UK_MPG_TO_US_MPG = 3.785411784 / 4.54609

// ≈ 0.8326742(gallon 比的倒数)
// 输入须为正数,否则返回 NaN(工厂对非有限值显示「—」)
const positiveOrNaN = (v: number): number => (v > 0 ? v : NaN)

export const FuelEconomyConverterClient = makeUnitConverter({
  slug: 'fuel-economy-converter',
  l10n: fuelEconomyConverterL10n,
  defaultValue: '30',
  defaultFrom: 'mpg-us',
  defaultTo: 'l100km',
  digits: 3,
  units: {
    'mpg-us': { label: 'Miles/Gallon US (mpg)', factor: 1, toBase: positiveOrNaN },
    'mpg-uk': {
      label: 'Miles/Gallon UK (mpg)',
      factor: UK_MPG_TO_US_MPG,
      toBase: (v) => positiveOrNaN(v) * UK_MPG_TO_US_MPG,
    },
    kml: {
      label: 'Kilometers/Liter (km/L)',
      factor: KML_TO_MPG, // 线性:1 km/L ≈ 2.3521458 mpg(US)
      toBase: (v) => positiveOrNaN(v) * KML_TO_MPG,
    },
    l100km: {
      label: 'Liters/100km (L/100km)',
      factor: 0, // 占位,实际走 toBase/fromBase(倒数关系)
      toBase: (v) => 235.215 / positiveOrNaN(v), // L/100km → US mpg
      fromBase: (b) => 235.215 / positiveOrNaN(b), // US mpg → L/100km
    },
  },
  note: '⛽ L/100km is inverse to mpg (lower = better): L/100km = 235.215 ÷ US mpg. km/L is linear: 1 km/L ≈ 2.35215 US mpg. UK mpg × 0.83267 = US mpg (1 UK gallon = 1.20095 US gallons). Enter a value greater than 0 (0 or negative is undefined). Values are approximate.',
})
