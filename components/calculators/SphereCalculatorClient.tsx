'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { sphereCalculatorL10n } from '@/lib/i18n/tools-l10n/sphere-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'sphere-calculator': sphereCalculatorL10n })

export const SphereCalculatorClient = makeCalculatorClient({
  slug: 'sphere-calculator',
  l10n: sphereCalculatorL10n,
  urlState: true,
  inputs: [{ key: 'r', label: 'Radius', default: '5', slider: { min: 1, max: 50, step: 0.5 } }],
  outputs: [
    { key: 'volume', label: 'Volume', highlight: true, sublabel: 'V = ⁴⁄₃ π r³' },
    { key: 'surface', label: 'Surface area', sublabel: 'SA = 4 π r²' },
  ],
  compute: (v, locale) => {
    const r = toNum(v.r)
    if (r < 0) {
      return { volume: `⚠️ ${tui('sphere-calculator', locale, 'errNonNegative', 'Radius cannot be negative')}`, surface: '—' }
    }
    // 公式放 sublabel,值保持纯数字(避免污染 Copy Summary / CSV)
    return {
      volume: fmtNum((4 / 3) * Math.PI * r ** 3, 4),
      surface: fmtNum(4 * Math.PI * r * r, 4),
    }
  },
  chart: { kind: 'shape', shape: 'sphere', dimKeys: ['r'], title: 'Shape preview' },
  note: '🔵 Sphere volume = ⁴⁄₃ π r³. Surface area = 4 π r².',
})
