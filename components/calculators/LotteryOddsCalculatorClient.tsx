'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNumStrict } from '@/lib/format'
import { LotteryOddsCalculatorL10n } from '@/lib/i18n/tools-l10n/lottery-odds-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'lottery-odds-calculator': LotteryOddsCalculatorL10n })

// ───────────────────────────────────────────
// Lottery Odds Calculator(奖级概率,双池超几何)
// ───────────────────────────────────────────
function nCk(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  k = Math.min(k, n - k)
  let r = 1
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i
  return r
}

/** 双池精确命中概率:a 个主号 + b 个副号(副池不存在时 b 恒按 1 处理) */
function tierProb(N: number, K: number, M: number, J: number, a: number, b: number): number {
  const main = (nCk(K, a) * nCk(N - K, K - a)) / nCk(N, K)
  if (M <= 0 || J <= 0) return main
  return main * ((nCk(J, b) * nCk(M - J, J - b)) / nCk(M, J))
}

function oneIn(p: number): string {
  const x = 1 / p
  return x < 1000 ? `1 in ${fmtNum(x, 1)}` : `1 in ${fmtNum(Math.round(x), 0)}`
}

export const LotteryOddsCalculatorClient = makeCalculatorClient({
  slug: 'lottery-odds-calculator',
  l10n: LotteryOddsCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'game', label: 'Game', default: 'powerball', options: [
      { label: 'Powerball', value: 'powerball' },
      { label: 'Mega Millions', value: 'mega' },
      { label: 'EuroMillions', value: 'euro' },
      { label: 'Custom', value: 'custom' },
    ]},
    { key: 'poolN', label: 'Custom: main pool size', default: '49', slider: { min: 10, max: 99, step: 1 } },
    { key: 'picksK', label: 'Custom: numbers picked', default: '6', slider: { min: 1, max: 12, step: 1 } },
    { key: 'bonusPool', label: 'Custom: bonus pool size', default: '27', slider: { min: 0, max: 99, step: 1 } },
    { key: 'bonusPicks', label: 'Custom: bonus numbers', default: '1', slider: { min: 0, max: 3, step: 1 } },
  ],
  outputs: [
    { key: 'jackpot', label: 'Jackpot odds', highlight: true },
    { key: 'jackpotPct', label: 'Jackpot probability' },
    { key: 'tier2', label: 'Second-tier odds' },
    { key: 'tier3', label: 'Third-tier odds' },
    { key: 'anyPrize', label: 'Odds of any prize' },
    { key: 'noPrize', label: 'Odds of nothing' },
    { key: 'totalCombos', label: 'Total combinations' },
  ],
  compute: (v, locale) => {
    const T = (key: string, fb: string) => tui('lottery-odds-calculator', locale, key, fb)
    // 各游戏参数与奖级表(官方奖级结构)
    const GAMES: Record<string, { N: number; K: number; M: number; J: number; t2: [number, number]; t3: [number, number]; tiers: [number, number][] }> = {
      powerball: {
        N: 69, K: 5, M: 26, J: 1, t2: [5, 0], t3: [4, 1],
        tiers: [[5, 1], [5, 0], [4, 1], [4, 0], [3, 1], [3, 0], [2, 1], [1, 1], [0, 1]],
      },
      mega: {
        // 2025-04 起 Mega Ball 池由 25 缩为 24:头奖 1/290,472,336
        N: 70, K: 5, M: 24, J: 1, t2: [5, 0], t3: [4, 1],
        tiers: [[5, 1], [5, 0], [4, 1], [4, 0], [3, 1], [3, 0], [2, 1], [1, 1], [0, 1]],
      },
      euro: {
        N: 50, K: 5, M: 12, J: 2, t2: [5, 1], t3: [5, 0],
        tiers: [[5, 2], [5, 1], [5, 0], [4, 2], [4, 1], [4, 0], [3, 2], [3, 1], [3, 0], [2, 2], [2, 1], [2, 0], [1, 2]],
      },
    }
    let N: number, K: number, M: number, J: number
    let t2: [number, number], t3: [number, number]
    let tiers: [number, number][] | null = null
    // 自定义玩法无副池(J=0)时可能凑不出与头奖可区分的第三奖级 → tier3 显示占位符
    let hasT3 = true
    // 隐式自定义:预设玩法下用户动了 "Custom:" 字段(偏离默认 49/6/27/1)时,
    // 死输入不如活回退 —— 按自定义口径计算并在 totalCombos 上标注,
    // 否则改 poolN 只改 URL 不改结果(交互验收 2026-10-18 实测)。
    const customTouched = v.poolN !== '49' || v.picksK !== '6' || v.bonusPool !== '27' || v.bonusPicks !== '1'
    if (v.game !== 'custom' && GAMES[v.game] && !customTouched) {
      const g = GAMES[v.game]
      N = g.N; K = g.K; M = g.M; J = g.J; t2 = g.t2; t3 = g.t3; tiers = g.tiers
    } else {
      N = Math.round(toNumStrict(v.poolN))
      K = Math.round(toNumStrict(v.picksK))
      M = Math.round(toNumStrict(v.bonusPool))
      J = Math.round(toNumStrict(v.bonusPicks))
      if ([N, K, M, J].some((n) => Number.isNaN(n)) || N < 2 || N > 99 || K < 1 || K > Math.min(12, N) || M < 0 || M > 99 || J < 0 || J > Math.min(3, M)) {
        return { jackpot: `⚠️ ${T('errInvalid', 'Main pool 2-99, picks 1-12 and ≤ pool, bonus 0-3 and ≤ bonus pool')}`, jackpotPct: '—', tier2: '—', tier3: '—', anyPrize: '—', noPrize: '—', totalCombos: '—' }
      }
      t2 = [K - 1, J]
      // 无副池时 [K, J−1] 退化为 [K, 0],恰好就是头奖本身(如 6/49 不开 bonus:
      // 头奖 Match 6 会被再次标成 "Third-tier"),不能当第三奖级重复展示——
      // 主池 ≥3 个号时降一档展示 Match K−2;主池太小则没有可区分的第三奖级
      if (J > 0) t3 = [K, J - 1]
      else if (K >= 3) t3 = [K - 2, 0]
      else {
        // 主池 ≤2 个号且无副池:凑不出第三个可区分奖级(占位值不会被展示)
        hasT3 = false
        t3 = t2
      }
    }
    const pJp = tierProb(N, K, M, J, K, J)
    if (!(pJp > 0)) {
      return { jackpot: `⚠️ ${T('errInvalid', 'Main pool 2-99, picks 1-12 and ≤ pool, bonus 0-3 and ≤ bonus pool')}`, jackpotPct: '—', tier2: '—', tier3: '—', anyPrize: '—', noPrize: '—', totalCombos: '—' }
    }
    const combos = nCk(N, K) * (M > 0 && J > 0 ? nCk(M, J) : 1)
    // 副池命中数为 0 时不显示 "+0"(官方奖级表惯例写作 "Match 5",非 "Match 5+0")
    const bonusTag = (b: number) => (M > 0 && J > 0 && b > 0 ? `+${b}` : '')
    // 自定义模式:anyPrize = 至少命中 1 个主号(无官方奖级表可加总)
    const anyP = tiers ? tiers.reduce((s, [a, b]) => s + tierProb(N, K, M, J, a, b), 0) : 1 - nCk(N - K, K) / nCk(N, K)
    // 奖池概率极小:保留 10 位小数再去掉尾零(0.0000003422%)
    const pctStr = (pJp * 100).toFixed(10).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
    return {
      jackpot: oneIn(pJp),
      jackpotPct: `${pctStr}%`,
      tier2: `${T('match', 'Match')} ${t2[0]}${bonusTag(t2[1])} · ${oneIn(tierProb(N, K, M, J, t2[0], t2[1]))}`,
      tier3: hasT3
        ? `${T('match', 'Match')} ${t3[0]}${bonusTag(t3[1])} · ${oneIn(tierProb(N, K, M, J, t3[0], t3[1]))}`
        : '—',
      anyPrize: `${fmtNum(anyP * 100, 2)}% · ${oneIn(anyP)}`,
      noPrize: `${fmtNum((1 - anyP) * 100, 2)}%`,
      totalCombos: `${fmtNum(combos, 0)}${v.game !== 'custom' && customTouched ? ` · ${T('customNumbers', 'custom numbers')}` : ''}`,
    }
  },
  presets: [
    { label: 'Powerball', values: { game: 'powerball' } },
    { label: 'Mega Millions', values: { game: 'mega' } },
    { label: 'EuroMillions', values: { game: 'euro' } },
    { label: 'Lotto 6/49 + bonus', values: { game: 'custom', poolN: '49', picksK: '6', bonusPool: '27', bonusPicks: '1' } },
  ],
  chart: {
    title: 'Any prize vs nothing (per ticket)',
    slices: [
      { valueKey: 'anyPrize', label: 'Wins any prize', color: 'var(--chart-teal)' },
      { valueKey: 'noPrize', label: 'Wins nothing', color: 'var(--chart-muted)' },
    ],
    centerLabel: 'Per ticket',
  },
  note: '🎲 Odds use exact hypergeometric math on both pools (main + bonus), matching the published 1-in-292,201,338 Powerball and 1-in-139,838,160 EuroMillions jackpots. Game structures — Powerball 5/69 + 1/26 · Mega Millions 5/70 + 1/24 · EuroMillions 5/50 + 2/12. For custom games "any prize" becomes "at least one main number matched" — prize tiers vary by operator.',
})
