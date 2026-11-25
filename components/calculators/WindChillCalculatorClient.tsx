'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { WindChillCalculatorL10n } from '@/lib/i18n/tools-l10n/wind-chill-calculator'

// ── 风寒计算器:气温 + 风速 → 体感温度(Environment Canada / JAG-TI 公式)──
export const WindChillCalculatorClient = makeCalculatorClient({
  slug: 'wind-chill-calculator',
  l10n: WindChillCalculatorL10n,
  inputs: [
    // 上限 50:°F 预设(23°F)要落在滑杆范围内 —— 旧上限 20 会让 °F 用户
    // 一进预设就出现「数字框 23、滑杆顶死在 20」的矛盾显示;°C 侧 >10 由
    // range 行的 ⚠️ 外推标注兜底(公式适用上限 10°C,见 note)
    { key: 'temp', label: 'Air temperature', default: '-5', slider: { min: -50, max: 50, step: 1 } },
    { key: 'tUnit', label: 'Temperature unit', default: 'C', options: [
      { label: '°C', value: 'C' },
      { label: '°F', value: 'F' },
    ]},
    { key: 'wind', label: 'Wind speed', default: '30', slider: { min: 0, max: 120, step: 1 } },
    { key: 'wUnit', label: 'Wind unit', default: 'kmh', options: [
      { label: 'km/h', value: 'kmh' },
      { label: 'mph', value: 'mph' },
      { label: 'm/s', value: 'ms' },
    ]},
  ],
  outputs: [
    { key: 'chill', label: 'Wind chill', highlight: true },
    { key: 'chillAlt', label: 'In the other unit' },
    { key: 'drop', label: 'Colder than calm air' },
    { key: 'range', label: 'Formula range check' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(WindChillCalculatorL10n, locale, k, fb)
    const t = Number(v.temp)
    const w = Number(v.wind)
    if (!isFinite(t) || !isFinite(w)) {
      return { chill: `⚠️ ${L('errInput', 'Enter numeric temperature and wind speed')}`, chillAlt: '—', drop: '—', range: '—' }
    }
    const deg = (x: number, digits = 1) => `${x >= 0 ? '' : '−'}${Math.abs(x).toFixed(digits)}°`
    // 归一到 °C 与 km/h 再套 JAG/TI 公式
    const tc = v.tUnit === 'F' ? (t - 32) * (5 / 9) : t
    const vkmh = v.wUnit === 'kmh' ? w : v.wUnit === 'mph' ? w * 1.609344 : w * 3.6
    const inRange = tc <= 10 && vkmh > 4.8
    const v016 = Math.pow(Math.max(vkmh, 0), 0.16)
    // JAG/TI(2001,公制版):W = 13.12 + 0.6215T − 11.37·V^0.16 + 0.3965·T·V^0.16
    const wcC = 13.12 + 0.6215 * tc - 11.37 * v016 + 0.3965 * tc * v016
    const outC = v.tUnit === 'C'
    const main = outC ? wcC : wcC * (9 / 5) + 32
    const alt = outC ? wcC * (9 / 5) + 32 : wcC
    const dropMain = outC ? wcC - tc : (wcC - tc) * (9 / 5)
    return {
      chill: `${deg(main)}${outC ? 'C' : 'F'}`,
      chillAlt: `${deg(alt)}${outC ? 'F' : 'C'}`,
      drop: deg(dropMain),
      range: inRange
        ? L('inRange', 'Valid — within the formula range')
        : `⚠️ ${L('outRange', 'Outside range — valid up to 10°C (50°F) and above 4.8 km/h wind')}`,
    }
  },
  chart: { kind: 'series', title: 'Wind chill vs wind speed' },
  series: (v) => {
    const t = Number(v.temp)
    const w = Number(v.wind)
    if (!isFinite(t) || !isFinite(w)) return null
    const outC = v.tUnit === 'C'
    const tc = v.tUnit === 'F' ? (t - 32) * (5 / 9) : t
    const vkmh = v.wUnit === 'kmh' ? w : v.wUnit === 'mph' ? w * 1.609344 : w * 3.6
    if (!isFinite(tc) || !isFinite(vkmh)) return null
    // 横轴刻度跟随所选风速单位(km/h 基准点换算取整),纵轴跟随所选温度单位 ——
    // 图表单位与结果卡一致,°F/mph 用户不再读到 °C/km/h 轴
    const marksKmh = [5, 10, 15, 20, 30, 40, 50, 60]
    const toUnit = (kmh: number) =>
      v.wUnit === 'mph' ? Math.round(kmh / 1.609344) : v.wUnit === 'ms' ? Math.round((kmh / 3.6) * 2) / 2 : kmh
    const marks = marksKmh.map(toUnit)
    const toC = (m: number) => (v.wUnit === 'mph' ? m * 1.609344 : v.wUnit === 'ms' ? m * 3.6 : m)
    const chillAt = (unitVal: number) => {
      const p = Math.pow(toC(unitVal), 0.16)
      return 13.12 + 0.6215 * tc - 11.37 * p + 0.3965 * tc * p
    }
    const disp = (c: number) => (outC ? c : c * (9 / 5) + 32)
    return {
      xLabels: marks.map((m) => (Number.isInteger(m) ? `${m}` : m.toFixed(1))),
      lines: [
        { key: 'chill', label: 'Wind chill', color: 'var(--chart-coral)', points: marks.map((m) => disp(chillAt(m))), area: true },
        { key: 'air', label: 'Actual air temp', color: 'var(--chart-muted)', points: marks.map(() => disp(tc)), dashed: true },
      ],
      highlightBetween: { a: 'air', b: 'chill' },
      formatY: (n) => `${n.toFixed(0)}°${outC ? 'C' : 'F'}`,
    }
  },
  presets: [
    { label: 'Frosty morning walk', values: { temp: '-5', tUnit: 'C', wind: '30', wUnit: 'kmh' } },
    { label: 'Nordic blast', values: { temp: '-15', tUnit: 'C', wind: '40', wUnit: 'kmh' } },
    { label: 'US units (23°F, 19 mph)', values: { temp: '23', tUnit: 'F', wind: '19', wUnit: 'mph' } },
  ],
  note: '🥶 Uses the Joint Action Group for Temperature Indices (JAG/TI) formula adopted by Environment Canada and the US NWS in 2001. It models exposed skin and is only defined for temps ≤ 10°C (50°F) and winds > 4.8 km/h (3 mph) — below that threshold the calculator flags the result as an extrapolation.',
})
