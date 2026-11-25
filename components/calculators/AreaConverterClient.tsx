'use client'

import { makeUnitConverter } from './makeUnitConverter'
import { areaConverterL10n } from '@/lib/i18n/tools-l10n/area-converter'

export const AreaConverterClient = makeUnitConverter({
  slug: 'area-converter',
  l10n: areaConverterL10n,
  defaultValue: '1',
  defaultFrom: 'sqm',
  defaultTo: 'sqft',
  digits: 4,
  units: {
    sqmm: { label: 'Square mm (mm²)', factor: 0.001 * 0.001 },
    sqcm: { label: 'Square cm (cm²)', factor: 0.01 * 0.01 },
    sqm: { label: 'Square meters (m²)', factor: 1 },
    hectare: { label: 'Hectares (ha)', factor: 10000 },
    sqkm: { label: 'Square km (km²)', factor: 1000 * 1000 },
    // 英制面积由精确英尺定义导出(1 ft = 0.3048 m,1 ac = 43560 ft²)
    sqin: { label: 'Square inches (in²)', factor: 0.00064516 },
    sqft: { label: 'Square feet (ft²)', factor: 0.3048 * 0.3048 },
    sqyd: { label: 'Square yards (yd²)', factor: 0.9144 * 0.9144 },
    acre: { label: 'Acres (ac)', factor: 0.3048 * 0.3048 * 43560 },
  },
  note: '📐 For real estate, land, and construction. Includes acres and hectares.',
})
