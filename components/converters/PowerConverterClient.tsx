'use client'

import { makeUnitConverter } from '../calculators/makeUnitConverter'
import { powerConverterL10n } from '@/lib/i18n/tools-l10n/power-converter'

export const PowerConverterClient = makeUnitConverter({
  slug: 'power-converter',
  l10n: powerConverterL10n,
  defaultValue: '1',
  defaultFrom: 'kw',
  defaultTo: 'hp',
  digits: 4,
  units: {
    milliwatt: { label: 'Milliwatts (mW)', factor: 0.001 },
    w: { label: 'Watts (W)', factor: 1 },
    kw: { label: 'Kilowatts (kW)', factor: 1000 },
    mw: { label: 'Megawatts (MW)', factor: 1000000 },
    gigawatt: { label: 'Gigawatts (GW)', factor: 1000000000 },
    hp: { label: 'Horsepower (hp)', factor: 745.699872 }, // 550 ft·lbf/s,同公式区数值
    'hp-metric': { label: 'Metric horsepower (PS)', factor: 735.49875 }, // 75 kgf·m/s,精确值
    'bs': { label: 'BTU/sec', factor: 1055.05585262 }, // IT 定义,同 energy-converter
    // 小写 c = gram-calorie(大写 Calorie 惯指千卡,易误导)
    'cal-s': { label: 'calories/sec (cal/s)', factor: 4.184 },
  },
  note: '⚡ Engine power in hp, electrical in kW, large plants in MW. 1 hp ≈ 746 W.',
})
