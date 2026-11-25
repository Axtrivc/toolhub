'use client'

import { makeUnitConverter } from './makeUnitConverter'
import { speedConverterL10n } from '@/lib/i18n/tools-l10n/speed-converter'

export const SpeedConverterClient = makeUnitConverter({
  slug: 'speed-converter',
  l10n: speedConverterL10n,
  defaultValue: '100',
  defaultFrom: 'kmh',
  defaultTo: 'mph',
  digits: 2,
  units: {
    // 精确因子:1 mph = 1609.344 m / 3600 s(国际英里精确定义),knot = 1852 m/h
    ms: { label: 'Meters/sec (m/s)', factor: 3600 / 1609.344 },
    kmh: { label: 'Kilometers/hour (km/h)', factor: 1000 / 1609.344 },
    mph: { label: 'Miles/hour (mph)', factor: 1 },
    knot: { label: 'Knots (kn)', factor: 1852 / 1609.344 },
    fps: { label: 'Feet/sec (ft/s)', factor: 15 / 22 },
  },
  note: '🏃 Supports m/s, km/h, mph, knots, and ft/s. Common use: converting speed limits between countries.',
})
