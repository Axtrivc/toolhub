'use client'

import { makeUnitConverter } from './makeUnitConverter'
import { volumeConverterL10n } from '@/lib/i18n/tools-l10n/volume-converter'

export const VolumeConverterClient = makeUnitConverter({
  slug: 'volume-converter',
  l10n: volumeConverterL10n,
  defaultValue: '1',
  defaultFrom: 'l',
  defaultTo: 'gal',
  digits: 4,
  units: {
    ml: { label: 'Milliliters (ml)', factor: 0.001 },
    l: { label: 'Liters (L)', factor: 1 },
    cbm: { label: 'Cubic meters (m³)', factor: 1000 },
    // US customary 精确因子(1 gal-US = 3.785411784 L 按定义,大单位为其整分)
    tsp: { label: 'Teaspoons (US)', factor: 0.00492892159375 },
    tbsp: { label: 'Tablespoons (US)', factor: 0.01478676478125 },
    floz: { label: 'Fluid ounces (US)', factor: 0.0295735295625 },
    cup: { label: 'Cups (US)', factor: 0.2365882365 },
    pt: { label: 'Pints (US)', factor: 0.473176473 },
    qt: { label: 'Quarts (US)', factor: 0.946352946 },
    gal: { label: 'Gallons (US)', factor: 3.785411784 },
  },
  note: '🥤 Includes metric (ml, L, m³) and US cooking units (tsp, tbsp, cup, gallon).',
})
