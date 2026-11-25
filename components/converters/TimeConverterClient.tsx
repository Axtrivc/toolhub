'use client'

import { makeUnitConverter } from '../calculators/makeUnitConverter'
import { timeConverterL10n } from '@/lib/i18n/tools-l10n/time-converter'

// ── 时间(Time 转 ms/s/min/h/day)──
export const TimeConverterClient = makeUnitConverter({
  slug: 'time-converter',
  l10n: timeConverterL10n,
  defaultValue: '1',
  defaultFrom: 'h',
  defaultTo: 'min',
  digits: 4,
  units: {
    ns: { label: 'Nanoseconds (ns)', factor: 1e-9 },
    us: { label: 'Microseconds (µs)', factor: 1e-6 },
    ms: { label: 'Milliseconds (ms)', factor: 0.001 },
    s: { label: 'Seconds (s)', factor: 1 },
    min: { label: 'Minutes (min)', factor: 60 },
    h: { label: 'Hours (h)', factor: 3600 },
    day: { label: 'Days (d)', factor: 86400 },
    week: { label: 'Weeks (wk)', factor: 604800 },
    month: { label: 'Months (mo)', factor: 2629800 }, // 平均 30.44 天
    year: { label: 'Years (yr)', factor: 31557600 }, // 365.25 天
  },
  note: '⏱️ Months and years use averages (30.44 days/month, 365.25 days/year).',
})
