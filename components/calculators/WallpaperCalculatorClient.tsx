'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum, toNumStrict } from '@/lib/format'
import { WallpaperCalculatorL10n } from '@/lib/i18n/tools-l10n/wallpaper-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'wallpaper-calculator': WallpaperCalculatorL10n })

// ── 壁纸卷数计算器(逐条法)──
export const WallpaperCalculatorClient = makeCalculatorClient({
  slug: 'wallpaper-calculator',
  l10n: WallpaperCalculatorL10n,
  inputs: [
    { key: 'perimeter', label: 'Total wall perimeter', suffix: 'ft', default: '48', slider: { min: 8, max: 160, step: 1 } },
    { key: 'height', label: 'Wall height', suffix: 'ft', default: '8', slider: { min: 6, max: 14, step: 0.5 } },
    { key: 'doors', label: 'Doors', default: '2', slider: { min: 0, max: 10, step: 1 } },
    { key: 'windows', label: 'Windows', default: '2', slider: { min: 0, max: 15, step: 1 } },
    { key: 'rollWidth', label: 'Roll width', suffix: 'in', default: '27', slider: { min: 18, max: 36, step: 0.5 } },
    // 默认 = 真实美式双卷 27 in × 27 ft(≈60.75 ft²);此前的 27×33 混拼了两种规格,卷面积虚高 ~22%
    { key: 'rollLength', label: 'Roll length', suffix: 'ft', default: '27', slider: { min: 10, max: 40, step: 0.5 } },
    { key: 'repeat', label: 'Pattern repeat', suffix: 'in', default: '10', slider: { min: 0, max: 36, step: 1 } },
  ],
  outputs: [
    { key: 'rolls', label: 'Rolls to buy', highlight: true },
    { key: 'strips', label: 'Strips needed' },
    { key: 'perRoll', label: 'Strips per roll' },
    { key: 'wallArea', label: 'Net wall area' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('wallpaper-calculator', locale, key, fb)
    const perimeter = toNumStrict(v.perimeter)
    const height = toNumStrict(v.height)
    const doors = Math.max(0, toNum(v.doors))
    const windows = Math.max(0, toNum(v.windows))
    const rollWidth = toNumStrict(v.rollWidth)
    const rollLength = toNumStrict(v.rollLength)
    const repeat = Math.max(0, toNum(v.repeat))
    if (isNaN(perimeter) || isNaN(height) || isNaN(rollWidth) || isNaN(rollLength) ||
        perimeter <= 0 || height <= 0 || rollWidth <= 0 || rollLength <= 0) {
      return {
        rolls: `⚠️ ${T('errInvalid', 'Enter valid dimensions (perimeter, height, roll width and length must be positive)')}`,
        strips: '—', perRoll: '—', wallArea: '—',
      }
    }
    // 逐条法:开门洞宽度(门 32in、窗 36in)后按卷宽裁条
    const lineIn = Math.max(0, perimeter * 12 - doors * 32 - windows * 36)
    const strips = Math.ceil(lineIn / rollWidth)
    // 每条长度 = 墙高 + 4in 修边 + 对花重复(整条须从花位同一起点裁)
    const stripH = height + 0.33 + (repeat > 0 ? repeat / 12 : 0)
    const perRoll = Math.floor(rollLength / stripH)
    if (perRoll < 1) {
      return {
        rolls: `⚠️ ${T('errTall', 'One strip is taller than the roll — check roll length or wall height')}`,
        strips: `${strips}`, perRoll: '—', wallArea: '—',
      }
    }
    const rolls = Math.ceil(strips / perRoll)
    const area = Math.max(0, perimeter * height - doors * 20 - windows * 15)
    return {
      rolls: `${rolls}`,
      strips: `${strips}`,
      perRoll: `${perRoll}`,
      wallArea: `${fmtNum(area, 0)} ft²`,
    }
  },
  sample: { perimeter: '48', height: '8', doors: '2', windows: '2', rollWidth: '27', rollLength: '27', repeat: '10' },
  presets: [
    { label: '12×12 ft room', values: { perimeter: '48', height: '8', doors: '2', windows: '2', rollWidth: '27', rollLength: '27', repeat: '10' } },
    { label: 'Single accent wall', values: { perimeter: '14', height: '9', doors: '0', windows: '0', rollWidth: '27', rollLength: '27', repeat: '0' } },
    { label: 'Euro roll, 10 ft ceiling', values: { perimeter: '40', height: '10', doors: '1', windows: '1', rollWidth: '21', rollLength: '33', repeat: '18' } },
  ],
  chart: { kind: 'compare', title: 'Double vs single rolls' },
  compare: (v) => {
    const perimeter = toNum(v.perimeter), height = toNum(v.height)
    const doors = Math.max(0, toNum(v.doors)), windows = Math.max(0, toNum(v.windows))
    const rollWidth = toNum(v.rollWidth), rollLength = toNum(v.rollLength), repeat = Math.max(0, toNum(v.repeat))
    if (!(perimeter > 0) || !(height > 0) || !(rollWidth > 0) || !(rollLength > 0)) return null
    const rollsFor = (len: number) => {
      const strips = Math.ceil(Math.max(0, perimeter * 12 - doors * 32 - windows * 36) / rollWidth)
      const stripH = height + 0.33 + (repeat > 0 ? repeat / 12 : 0)
      const perRoll = Math.floor(len / stripH)
      return perRoll < 1 ? null : Math.ceil(strips / perRoll)
    }
    const dbl = rollsFor(rollLength)
    // 美式单卷 = 双卷的一半:27 in × 13.5 ft(27×16.5 并非真实规格)
    const single = rollsFor(13.5)
    if (dbl == null || single == null) return null
    return {
      rows: [
        { label: 'Your roll', segments: [{ label: 'Rolls', value: dbl, color: 'var(--chart-coral)' }] },
        { label: 'US single (13.5 ft)', segments: [{ label: 'Rolls', value: single, color: 'var(--chart-amber)' }] },
      ],
      formatTotal: (n) => `${Math.round(n)}`,
    }
  },
  note: '🧱 Strip counting beats area division: every strip must start at the same point in the pattern, so a repeat eats real length per strip. US "double rolls" (27 in × 27 ft) and Euro rolls (21 in × 33 ft) waste far less than 13.5 ft singles. Buy one extra roll — dye lots differ.',
})
