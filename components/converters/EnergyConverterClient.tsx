'use client'

import { makeUnitConverter } from '../calculators/makeUnitConverter'
import { energyConverterL10n } from '@/lib/i18n/tools-l10n/energy-converter'

// ── 能量(Joule/Calorie/kWh/BTU)──
export const EnergyConverterClient = makeUnitConverter({
  slug: 'energy-converter',
  l10n: energyConverterL10n,
  defaultValue: '1',
  defaultFrom: 'kcal',
  defaultTo: 'kj',
  digits: 4,
  units: {
    j: { label: 'Joules (J)', factor: 1 },
    kj: { label: 'Kilojoules (kJ)', factor: 1000 },
    mj: { label: 'Megajoules (MJ)', factor: 1000000 },
    cal: { label: 'Calories (cal)', factor: 4.184 },
    kcal: { label: 'Kilocalories (kcal)', factor: 4184 },
    wh: { label: 'Watt-hours (Wh)', factor: 3600 },
    kwh: { label: 'Kilowatt-hours (kWh)', factor: 3600000 },
    btu: { label: 'British Thermal Units (BTU)', factor: 1055.05585262 }, // IT 卡定义
    ftlbf: { label: 'Foot-pounds (ft·lbf)', factor: 1.3558179483314004 },
    ev: { label: 'Electron-volts (eV)', factor: 1.602176634e-19 }, // SI 精确值
  },
  note: '⚡ Food "Calories" are actually kilocalories (kcal). 1 kcal = 4.184 kJ.',
})
