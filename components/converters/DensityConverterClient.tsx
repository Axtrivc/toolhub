'use client'

import { makeUnitConverter } from '../calculators/makeUnitConverter'
import { densityConverterL10n } from '@/lib/i18n/tools-l10n/density-converter'

/** 第七批:线性单位转换器(mass-converter 已合并进 WeightConverterClient,见 batch2Clients.tsx) */

export const DensityConverterClient = makeUnitConverter({
  slug: 'density-converter',
  l10n: densityConverterL10n,
  defaultValue: '1',
  defaultFrom: 'kgm3',
  defaultTo: 'gl',
  digits: 4,
  units: {
    'kgm3': { label: 'kg/m³', factor: 1 },
    'gcm3': { label: 'g/cm³', factor: 1000 },
    'gl': { label: 'g/L', factor: 1 },
    'gml': { label: 'g/mL', factor: 1000 },
    'lbft3': { label: 'lb/ft³', factor: 16.01846337396014 }, // 0.45359237 kg ÷ 0.028316846592 m³
    'lbgal': { label: 'lb/US gal', factor: 119.82642731697485 }, // 0.45359237 kg ÷ 0.003785411784 m³
    'lbin3': { label: 'lb/in³', factor: 27679.904710203125 }, // 0.45359237 kg ÷ 0.000016387064 m³
  },
  note: '🧪 Density = mass ÷ volume. Water = 1000 kg/m³ = 1 g/cm³. Gold = 19,320 kg/m³.',
})
