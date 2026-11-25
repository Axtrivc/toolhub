'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { toNum } from '@/lib/format'
import { RaceTimePredictorL10n } from '@/lib/i18n/tools-l10n/race-time-predictor'
import { fmtClock } from './batch26Calculators.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'race-time-predictor': RaceTimePredictorL10n })

// ───────────────────────────────────────────
// Race Time Predictor(Riegel 1.06)
// ───────────────────────────────────────────
const RIEGEL_DIST: Record<string, number> = { '5': 5, '10': 10, half: 21.0975, marathon: 42.195 }

export const RaceTimePredictorClient = makeCalculatorClient({
  slug: 'race-time-predictor',
  l10n: RaceTimePredictorL10n,
  urlState: true,
  inputs: [
    { key: 'dist', label: 'Recent race distance', default: '10', options: [
      { label: '5K', value: '5' },
      { label: '10K', value: '10' },
      { label: 'Half', value: 'half' },
      // 'Full'(与 'Half' 成对)而非 'Marathon':分段控件每段在 360px 下
      // 仅 ~60px 宽,8 字符的 'Marathon' 会被 truncate 成 "Marat…";
      // 全称保留在图表 x 轴与输出卡("Equivalent marathon")
      { label: 'Full', value: 'marathon' },
    ]},
    // max 6:6 小时开外是走跑结合全马的常见区间(多数赛事关门 6:00-6:30),
    // 滑杆应能表达主流输入;更慢的手输仍有效
    { key: 'hours', label: 'Hours', default: '0', slider: { min: 0, max: 6, step: 1 } },
    { key: 'minutes', label: 'Minutes', default: '50', slider: { min: 0, max: 59, step: 1 } },
    { key: 'seconds', label: 'Seconds', default: '0', slider: { min: 0, max: 59, step: 1 } },
    { key: 'target', label: 'Predict for', default: 'marathon', options: [
      { label: '5K', value: '5' },
      { label: '10K', value: '10' },
      { label: 'Half', value: 'half' },
      // 同 dist:短标签防 360px 截断(见上方注释)
      { label: 'Full', value: 'marathon' },
    ]},
  ],
  outputs: [
    { key: 'predicted', label: 'Predicted time', highlight: true, sublabel: 'Riegel exponent 1.06' },
    { key: 'pace', label: 'Goal pace', sublabel: 'min/km at target' },
    { key: 'pred5k', label: 'Equivalent 5K' },
    { key: 'pred10k', label: 'Equivalent 10K' },
    { key: 'predHalf', label: 'Equivalent half' },
    { key: 'predMara', label: 'Equivalent marathon' },
  ],
  compute: (v, locale) => {
    const h = toNum(v.hours), m = toNum(v.minutes), s = toNum(v.seconds)
    // 全程按「分钟」累计:fmtClock 的入参口径是分钟(×60 得秒),此前误传
    // 小时会把所有输出压缩 60 倍(5K 显示 0:24 而非 23:59、配速 0:05 而非 5:27)
    const t1 = h * 60 + m + s / 60
    const d1 = RIEGEL_DIST[v.dist] ?? 10
    if (!(t1 > 0) || h < 0 || m < 0 || s < 0) {
      return {
        predicted: `⚠️ ${tui('race-time-predictor', locale, 'errInvalid', 'Finish time must be above zero')}`,
        pace: '—', pred5k: '—', pred10k: '—', predHalf: '—', predMara: '—',
      }
    }
    const predict = (d2: number) => t1 * Math.pow(d2 / d1, 1.06)
    const dTarget = RIEGEL_DIST[v.target] ?? 42.195
    return {
      predicted: fmtClock(predict(dTarget)),
      pace: `${fmtClock(predict(dTarget) / dTarget)} /km`,
      pred5k: fmtClock(predict(5)),
      pred10k: fmtClock(predict(10)),
      predHalf: fmtClock(predict(21.0975)),
      predMara: fmtClock(predict(42.195)),
    }
  },
  chart: { kind: 'series', title: 'Equivalent times by distance' },
  series: (v, locale) => {
    const h = toNum(v.hours), m = toNum(v.minutes), s = toNum(v.seconds)
    // 与 compute 同口径:分钟(fmtClock/formatY 均按分钟解释)
    const t1 = h * 60 + m + s / 60
    const d1 = RIEGEL_DIST[v.dist] ?? 10
    if (!(t1 > 0) || h < 0 || m < 0 || s < 0) return null
    // x 轴距离标签复用 opt.dist.* 词典:zh 页不再出现英文 'Half'/'Marathon'
    const dl = (key: string, fb: string) => tui('race-time-predictor', locale, key, fb)
    return {
      xLabels: [
        dl('opt.dist.5', '5K'),
        dl('opt.dist.10', '10K'),
        dl('opt.dist.half', 'Half'),
        // 图表轴标签空间充裕,保留全称(分段控件里才用短标签 'Full')
        dl('opt.dist.marathon', 'Marathon'),
      ],
      lines: [{
        key: 'predicted', label: 'Predicted time', color: 'var(--chart-coral)',
        points: [5, 10, 21.0975, 42.195].map((d) => t1 * Math.pow(d / d1, 1.06)),
        area: true,
      }],
      formatY: (n) => fmtClock(n),
    }
  },
  presets: [
    { label: '10K → Marathon', values: { dist: '10', hours: '0', minutes: '50', seconds: '0', target: 'marathon' } },
    { label: '5K PR → 10K', values: { dist: '5', hours: '0', minutes: '22', seconds: '30', target: '10' } },
    { label: 'Half → Marathon', values: { dist: 'half', hours: '1', minutes: '45', seconds: '0', target: 'marathon' } },
  ],
  note: '📐 Riegel assumes equal fitness and real training for the new distance — jumping from a 5K to a marathon usually adds a 2-4% reality tax. Fueling and heat hit the longest races hardest.',
})
