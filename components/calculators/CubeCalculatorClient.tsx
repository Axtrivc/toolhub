'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { cubeCalculatorL10n } from '@/lib/i18n/tools-l10n/cube-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'cube-calculator': cubeCalculatorL10n })

export const CubeCalculatorClient = makeCalculatorClient({
  slug: 'cube-calculator',
  l10n: cubeCalculatorL10n,
  urlState: true,
  inputs: [{ key: 'side', label: 'Side length', default: '5', slider: { min: 1, max: 50, step: 0.5 } }],
  outputs: [
    { key: 'volume', label: 'Volume', highlight: true, sublabel: 'V = s³' },
    { key: 'surface', label: 'Surface area', sublabel: 'SA = 6s²' },
  ],
  compute: (v, locale) => {
    const s = toNum(v.side)
    // 负边长无几何意义:奇次幂会输出负体积,偶次幂则把错误伪装成正值
    if (s < 0) {
      return { volume: `⚠️ ${tui('cube-calculator', locale, 'errNonNegative', 'Side length cannot be negative')}`, surface: '—' }
    }
    // 公式放 sublabel,值保持纯数字(避免污染 Copy Summary / CSV)
    return {
      volume: fmtNum(s ** 3, 4),
      surface: fmtNum(6 * s * s, 4),
    }
  },
  chart: { kind: 'shape', shape: 'cube', dimKeys: ['side'], title: 'Shape preview' },
  note: '🧊 Cube volume = side³. Surface area = 6 × side².',
})
