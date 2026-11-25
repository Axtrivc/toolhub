'use client'

import { makeUnitConverter } from '../calculators/makeUnitConverter'
import { pressureConverterL10n } from '@/lib/i18n/tools-l10n/pressure-converter'

// ── 压力(Pascal/Bar/PSI/atm)──
export const PressureConverterClient = makeUnitConverter({
  slug: 'pressure-converter',
  l10n: pressureConverterL10n,
  defaultValue: '1',
  defaultFrom: 'bar',
  defaultTo: 'psi',
  digits: 4,
  units: {
    pa: { label: 'Pascals (Pa)', factor: 1 },
    kpa: { label: 'Kilopascals (kPa)', factor: 1000 },
    mpa: { label: 'Megapascals (MPa)', factor: 1000000 },
    bar: { label: 'Bars (bar)', factor: 100000 },
    mbar: { label: 'Millibars (mbar)', factor: 100 },
    psi: { label: 'Pounds/sq inch (psi)', factor: 6894.757293168361 },
    'kgfcm2': { label: 'Kilogram-force/cm² (kgf/cm²)', factor: 98066.5 },
    atm: { label: 'Atmospheres (atm)', factor: 101325 },
    torr: { label: 'Torr (mmHg)', factor: 133.32236842105263 }, // = 101325/760
    inhg: { label: 'Inches of mercury (inHg)', factor: 3386.389 },
  },
  note: '🎈 Used in tire pressure, weather, and engineering. 1 atm = 101325 Pa = 14.7 psi.',
})
