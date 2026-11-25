'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { DewPointCalculatorL10n } from '@/lib/i18n/tools-l10n/dew-point-calculator'

// ── 露点计算器 ──
export const DewPointCalculatorClient = makeCalculatorClient({
  slug: 'dew-point-calculator',
  l10n: DewPointCalculatorL10n,
  sample: { temp: '25', tUnit: 'C', rh: '60' },
  urlState: true,
  inputs: [
    { key: 'temp', label: 'Air temperature', default: '25', slider: { min: -30, max: 50, step: 1 } },
    { key: 'tUnit', label: 'Temperature unit', default: 'C', options: [
      { label: '°C', value: 'C' },
      { label: '°F', value: 'F' },
    ]},
    { key: 'rh', label: 'Relative humidity', suffix: '%', default: '60', slider: { min: 1, max: 100, step: 1 } },
  ],
  outputs: [
    { key: 'dewPoint', label: 'Dew point', highlight: true },
    { key: 'dewAlt', label: 'In the other unit' },
    { key: 'absHumidity', label: 'Absolute humidity' },
    { key: 'comfort', label: 'Comfort level' },
  ],
  compute: (v, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(DewPointCalculatorL10n, locale, k, fb)
    // toNumStrict:与 heat-index 同口径,空串/非法显式 ⚠️ 而非静默按 0°C 计算
    const t = toNumStrict(v.temp)
    const rh = Number(v.rh)
    if (!isFinite(t) || !isFinite(rh) || rh <= 0 || rh > 100) {
      return { dewPoint: `⚠️ ${L('errInput', 'Enter a numeric temperature and humidity 1-100%')}`, dewAlt: '—', absHumidity: '—', comfort: '—' }
    }
    const outC = v.tUnit === 'C'
    const tc = outC ? t : ((t - 32) * 5) / 9
    // Magnus-Tetens:a=17.27, b=237.7°C
    const a = 17.27, b = 237.7
    const gamma = Math.log(rh / 100) + (a * tc) / (b + tc)
    const tdC = (b * gamma) / (a - gamma)
    // 绝对湿度(Magnus 饱和汽压 6.112 hPa 版)
    const es = 6.112 * Math.exp((17.62 * tc) / (243.12 + tc))
    const ah = (216.7 * (rh / 100) * es) / (273.15 + tc)
    const comfort =
      tdC < 10 ? L('comfort.dry', 'Dry — skin and sinuses notice it') :
      tdC < 16 ? L('comfort.ok', 'Comfortable — the target indoor range') :
      tdC < 18 ? L('comfort.humid', 'Noticeably humid') :
      tdC < 21 ? L('comfort.sticky', 'Sticky and uncomfortable for most people') :
      L('comfort.oppressive', 'Oppressive — tropical air, exertion becomes risky')
    return {
      // tdC 恒为摄氏露点:°F 模式主输出须先 C→F 换算再贴 °F 标签,
      // 「另一单位」就是摄氏原值(旧代码 F 模式把摄氏值当华氏再做 F→C,双重换算全错)
      dewPoint: `${fmtNum(outC ? tdC : (tdC * 9) / 5 + 32, 1)}°${outC ? 'C' : 'F'}`,
      dewAlt: `${fmtNum(outC ? (tdC * 9) / 5 + 32 : tdC, 1)}°${outC ? 'F' : 'C'}`,
      absHumidity: `${fmtNum(ah, 1)} g/m³`,
      comfort,
    }
  },
  chart: { kind: 'series', title: 'Dew point vs humidity at your temperature' },
  series: (v) => {
    const t = toNumStrict(v.temp)
    if (!isFinite(t)) return null
    const outC = v.tUnit === 'C'
    const tc = outC ? t : ((t - 32) * 5) / 9
    const conv = (c: number) => (outC ? c : (c * 9) / 5 + 32)
    const rhs = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
    const dewAt = (r: number) => {
      const gamma = Math.log(r / 100) + (17.27 * tc) / (237.7 + tc)
      return (237.7 * gamma) / (17.27 - gamma)
    }
    return {
      xLabels: rhs.map((r) => `${r}%`),
      lines: [
        { key: 'dew', label: 'Dew point', color: 'var(--chart-coral)', points: rhs.map((r) => conv(dewAt(r))), area: true },
        { key: 'air', label: 'Air temperature', color: 'var(--chart-muted)', points: rhs.map(() => conv(tc)), dashed: true },
      ],
      formatY: (x) => `${x.toFixed(0)}°${outC ? 'C' : 'F'}`,
    }
  },
  presets: [
    { label: 'Comfortable room: 23°C, 50%', values: { temp: '23', tUnit: 'C', rh: '50' } },
    { label: 'Humid summer morning: 28°C, 85%', values: { temp: '28', tUnit: 'C', rh: '85' } },
    { label: 'Desert air: 35°C, 15%', values: { temp: '35', tUnit: 'C', rh: '15' } },
    { label: 'Winter heating: 21°C, 25%', values: { temp: '21', tUnit: 'C', rh: '25' } },
  ],
  note: '💧 Magnus-Tetens with a = 17.27, b = 237.7 °C — accurate to about ±0.35 °C for RH > 50%. Dew point tracks the actual moisture in the air, so it beats relative humidity for comfort: below a 10 °C dew point air feels dry, past 18 °C it feels sticky regardless of the thermometer. At 100% RH the dew point equals the air temperature.',
})
