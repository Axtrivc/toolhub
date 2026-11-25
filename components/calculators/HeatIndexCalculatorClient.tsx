'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { HeatIndexCalculatorL10n } from '@/lib/i18n/tools-l10n/heat-index-calculator'

/** NWS Rothfusz 回归(含 1984 修正项与 <80°F 简式回退),T 为 °F,R 为相对湿度 % */
function rothfuszHI(tf: number, rh: number): number {
  const t2 = tf * tf, r2 = rh * rh
  let hi =
    -42.379 + 2.04901523 * tf + 10.14333127 * rh
    - 0.22475541 * tf * rh - 0.00683783 * t2 - 0.05481717 * r2
    + 0.00122874 * t2 * rh + 0.00085282 * tf * r2 - 0.00000199 * t2 * r2
  // 低湿度/高湿度低温度的 NWS 1984 修正(分支内 |tf−95| ≤ 17,根号安全)
  if (rh < 13 && tf >= 80 && tf <= 112) {
    hi -= ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(tf - 95)) / 17)
  }
  if (rh > 85 && tf >= 80 && tf <= 87) {
    hi += ((rh - 85) / 10) * ((87 - tf) / 5)
  }
  // NWS 官方算法(wpc.ncep.noaa.gov/html/heatindex_equation.shtml):先算简式,
  // 「简式结果与气温」的均值 < 80°F 才用简式;≥ 80°F 用回归。
  // 注意均值对象是气温 tf,不是回归值 hi —— 低温端回归外推出 200°F+ 的荒谬值,
  // 若拿 hi 均值会把阈值拖过 80°F 使回退失效(20°F/50% 曾输出 206.5°F)。
  const simple = 0.5 * (tf + 61.0 + (tf - 68.0) * 1.2 + rh * 0.094)
  if ((tf + simple) / 2 < 80) return simple
  return hi
}

// ── 湿热指数(体感温度)计算器 ──
export const HeatIndexCalculatorClient = makeCalculatorClient({
  slug: 'heat-index-calculator',
  l10n: HeatIndexCalculatorL10n,
  sample: { temp: '92', tUnit: 'F', rh: '70' },
  urlState: true,
  inputs: [
    { key: 'temp', label: 'Air temperature', default: '92', slider: { min: 20, max: 120, step: 1 } },
    { key: 'tUnit', label: 'Temperature unit', default: 'F', options: [
      { label: '°F', value: 'F' },
      { label: '°C', value: 'C' },
    ]},
    { key: 'rh', label: 'Relative humidity', suffix: '%', default: '70', slider: { min: 0, max: 100, step: 1 } },
  ],
  outputs: [
    { key: 'hi', label: 'Heat index', highlight: true },
    { key: 'hiAlt', label: 'In the other unit' },
    { key: 'diff', label: 'Hotter than the thermometer' },
    { key: 'risk', label: 'Risk level' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(HeatIndexCalculatorL10n, locale, k, fb)
    // toNumStrict:空串/非法显式报错,而不是 Number('') 静默折叠成 0°F 出结果
    // (与其余 6 个 B11 工具的 errNumeric 门控同口径)
    const t = toNumStrict(v.temp)
    const rh = toNumStrict(v.rh)
    if (!isFinite(t) || !isFinite(rh) || rh < 0 || rh > 100) {
      return { hi: `⚠️ ${L('errInput', 'Enter a numeric temperature and humidity 0-100%')}`, hiAlt: '—', diff: '—', risk: '—' }
    }
    const outF = v.tUnit === 'F'
    const tf = outF ? t : (t * 9) / 5 + 32
    const hiF = rothfuszHI(tf, rh)
    const main = outF ? hiF : ((hiF - 32) * 5) / 9
    const alt = outF ? ((hiF - 32) * 5) / 9 : hiF
    const diff = outF ? hiF - tf : ((hiF - tf) * 5) / 9
    const risk =
      hiF >= 125 ? L('risk.extreme', 'Extreme danger — heat stroke imminent') :
      hiF >= 103 ? L('risk.danger', 'Danger — heat cramps/exhaustion likely') :
      hiF >= 90 ? L('risk.extremeCaution', 'Extreme caution — sunstroke possible') :
      hiF >= 80 ? L('risk.caution', 'Caution — fatigue possible with prolonged exposure') :
      L('risk.below', 'Below the 80°F caution threshold')
    return {
      hi: `${fmtNum(main, 1)}°${outF ? 'F' : 'C'}`,
      hiAlt: `${fmtNum(alt, 1)}°${outF ? 'C' : 'F'}`,
      // 干热时 HI 低于气温(Rothfusz 在 105°F/15% 给 ~101.6°F):fmtNum 自带
      // 负号,前缀 "+" 只在非负时补,避免出现 "+-3.4°"
      diff: `${diff >= 0 ? '+' : ''}${fmtNum(diff, 1)}°`,
      risk,
    }
  },
  chart: { kind: 'series', title: 'Heat index vs humidity at your temperature' },
  series: (v) => {
    const t = toNumStrict(v.temp)
    if (!isFinite(t)) return null
    const outF = v.tUnit === 'F'
    const tf = outF ? t : (t * 9) / 5 + 32
    const conv = (f: number) => (outF ? f : ((f - 32) * 5) / 9)
    // 5 个采样点:11 点时移动端抽稀规则(ceil(n/4)=3 → 0,30,60,90,+末点100)
    // 会让 "90%" 与 "100%" 挤进一个步距(375px 下 ≈18px)叠成 "90100%";
    // n=5 抽稀后标签为 0%/50%/100%,任意宽度都不相邻
    const rhs = [0, 25, 50, 75, 100]
    return {
      xLabels: rhs.map((r) => `${r}%`),
      lines: [
        { key: 'hi', label: 'Heat index', color: 'var(--chart-ink)', points: rhs.map((r) => conv(rothfuszHI(tf, r))), area: true },
        { key: 'air', label: 'Actual air temp', color: 'var(--chart-muted)', points: rhs.map(() => conv(tf)), dashed: true },
      ],
      formatY: (x) => `${x.toFixed(0)}°${outF ? 'F' : 'C'}`,
    }
  },
  presets: [
    { label: 'Midwest heat wave: 92°F, 70%', values: { temp: '92', tUnit: 'F', rh: '70' } },
    { label: 'Dry desert: 105°F, 15%', values: { temp: '105', tUnit: 'F', rh: '15' } },
    { label: 'Tropical: 88°F, 90%', values: { temp: '88', tUnit: 'F', rh: '90' } },
    { label: 'Europe: 34°C, 55%', values: { temp: '34', tUnit: 'C', rh: '55' } },
  ],
  note: '🔥 NWS Rothfusz regression with the 1984 low-humidity/high-humidity adjustments and the simple-formula fallback below 80°F. Full sun adds up to 15°F. The index is defined for T ≥ 80°F and RH ≥ 40%; below that the thermometer reads close to how it feels.',
})
