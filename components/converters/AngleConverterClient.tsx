'use client'

import { makeUnitConverter } from '../calculators/makeUnitConverter'
import { angleConverterL10n } from '@/lib/i18n/tools-l10n/angle-converter'

// ── 角度(Degree/Radian/Gradian)──
export const AngleConverterClient = makeUnitConverter({
  slug: 'angle-converter',
  l10n: angleConverterL10n,
  defaultValue: '90',
  defaultFrom: 'deg',
  defaultTo: 'rad',
  digits: 6,
  units: {
    deg: { label: 'Degrees (°)', factor: 1 },
    rad: { label: 'Radians (rad)', factor: 180 / Math.PI },
    mrad: { label: 'Milliradians (mrad)', factor: 180 / Math.PI / 1000 },
    grad: { label: 'Gradians (grad)', factor: 0.9 },
    arcmin: { label: 'Arc minutes (′)', factor: 1 / 60 },
    arcsec: { label: 'Arc seconds (″)', factor: 1 / 3600 },
    rev: { label: 'Revolutions (rev)', factor: 360 },
  },
  note: '📐 Used in math, engineering, and navigation. 1 revolution = 360° = 2π rad.',
})
