'use client'

import { makeUnitConverter } from '../calculators/makeUnitConverter'
import { frequencyConverterL10n } from '@/lib/i18n/tools-l10n/frequency-converter'

// ── 频率(Hz/kHz/MHz/GHz/RPM)──
export const FrequencyConverterClient = makeUnitConverter({
  slug: 'frequency-converter',
  l10n: frequencyConverterL10n,
  defaultValue: '1',
  defaultFrom: 'mhz',
  defaultTo: 'hz',
  digits: 4,
  units: {
    hz: { label: 'Hertz (Hz)', factor: 1 },
    khz: { label: 'Kilohertz (kHz)', factor: 1000 },
    mhz: { label: 'Megahertz (MHz)', factor: 1000000 },
    ghz: { label: 'Gigahertz (GHz)', factor: 1000000000 },
    rpm: { label: 'Revolutions/min (RPM)', factor: 1 / 60 },
    'deg-s': { label: 'Degrees/second (°/s)', factor: 1 / 360 },
    'rad-s': { label: 'Radians/second (rad/s)', factor: 1 / (2 * Math.PI) },
  },
  note: '📡 CPU clocks in GHz, audio in Hz-kHz, rotation in RPM.',
})
