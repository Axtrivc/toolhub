'use client'

import { makeUnitConverter } from '../calculators/makeUnitConverter'
import { flowRateConverterL10n } from '@/lib/i18n/tools-l10n/flow-rate-converter'

export const FlowRateConverterClient = makeUnitConverter({
  slug: 'flow-rate-converter',
  l10n: flowRateConverterL10n,
  defaultValue: '1',
  defaultFrom: 'lmin',
  defaultTo: 'gpm',
  digits: 4,
  units: {
    // 基准是 L/s:1 m³/s = 1000 L/s;1 L/h = 1/3600 L/s
    'm3s': { label: 'm³/sec', factor: 1000 },
    'ls': { label: 'Liters/sec (L/s)', factor: 1 },
    'lmin': { label: 'Liters/min (L/min)', factor: 1 / 60 },
    'lh': { label: 'Liters/hour (L/h)', factor: 1 / 3600 },
    // m³/hour:1 m³ = 1000 L,1 h = 3600 s → 1000/3600 L/s
    'm3h': { label: 'm³/hour', factor: 1000 / 3600 },
    // 基准是 L/s(1 L/s),系数须换算到升:
    //   1 US gallon/min = 3.785411784 L / 60 s = 0.0630902 L/s
    //   1 US gallon/sec = 3.785411784 L/s
    //   1 ft³/min = 28.316846592 L / 60 s = 0.471947443 L/s
    // (旧值按 m³/s 基准写,全部差 1000 倍)
    'gpm': { label: 'Gallons/min US (gpm)', factor: 0.0630902 },
    'gps': { label: 'Gallons/sec US', factor: 3.785411784 },
    'cfm': { label: 'ft³/min (CFM)', factor: 0.471947443 },
  },
  note: '🚰 Pipe and pump flow rates. Used in plumbing, HVAC, and irrigation.',
})
