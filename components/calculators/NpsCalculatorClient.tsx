'use client'

import { makeCalculatorClient } from '../calculator/makeCalculatorClient'
import { fmtNum, toNum } from '@/lib/format'
import { NpsCalculatorL10n } from '@/lib/i18n/tools-l10n/nps-calculator'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'

const tui = makeRegistryTui({ 'nps-calculator': NpsCalculatorL10n })

// ───────────────────────────────────────────
// NPS Calculator(推荐者 − 贬损者)
// NPS = %promoters − %detractors;passives 只进分母。
// ───────────────────────────────────────────
export const NpsCalculatorClient = makeCalculatorClient({
  slug: 'nps-calculator',
  l10n: NpsCalculatorL10n,
  urlState: true,
  inputs: [
    { key: 'promoters', label: 'Promoters (9-10)', default: '250', slider: { min: 0, max: 1000, step: 5 } },
    { key: 'passives', label: 'Passives (7-8)', default: '90', slider: { min: 0, max: 1000, step: 5 } },
    { key: 'detractors', label: 'Detractors (0-6)', default: '60', slider: { min: 0, max: 1000, step: 5 } },
  ],
  presets: [
    // 三档 Bain 等级各一组,均恰好 1,000 份回复,标签分值与 compute 口径一致:
    // (250-500)/1000=-25;(600-150)/1000=+45;(800-60)/1000=+74
    { label: 'Struggling (-25, 1,000 resp.)', values: { promoters: '250', passives: '250', detractors: '500' } },
    { label: 'Solid B2B (+45, 1,000 resp.)', values: { promoters: '600', passives: '250', detractors: '150' } },
    { label: 'World-class (+74, 1,000 resp.)', values: { promoters: '800', passives: '140', detractors: '60' } },
  ],
  outputs: [
    { key: 'totalResponses', label: 'Total responses' },
    { key: 'npsScore', label: 'NPS', highlight: true },
    { key: 'promotersPct', label: 'Promoters' },
    { key: 'passivesPct', label: 'Passives' },
    { key: 'detractorsPct', label: 'Detractors' },
    { key: 'level', label: 'Bain benchmark level' },
  ],
  compute: (v, locale) => {
    const p = toNum(v.promoters)
    const pa = toNum(v.passives)
    const d = toNum(v.detractors)
    if (p < 0 || pa < 0 || d < 0 || isNaN(p) || isNaN(pa) || isNaN(d)) {
      return { totalResponses: '—', npsScore: `⚠️ ${tui('nps-calculator', locale, 'errNonNegative', 'Response counts cannot be negative')}`, promotersPct: '—', passivesPct: '—', detractorsPct: '—', level: '—' }
    }
    const total = p + pa + d
    if (total <= 0) {
      return { totalResponses: '0', npsScore: `⚠️ ${tui('nps-calculator', locale, 'errEmpty', 'Enter at least one response')}`, promotersPct: '—', passivesPct: '—', detractorsPct: '—', level: '—' }
    }
    const nps = Math.round(((p - d) / total) * 100)
    const pct = (x: number) => `${fmtNum((x / total) * 100, 1)}%`
    const levelKey = nps < 0 ? 'level.low' : nps <= 30 ? 'level.ok' : nps <= 70 ? 'level.good' : 'level.excellent'
    const levelFb = nps < 0 ? 'Needs urgent work' : nps <= 30 ? 'Good' : nps <= 70 ? 'Great' : 'Excellent'
    return {
      totalResponses: `${total.toLocaleString('en-US')}`,
      npsScore: `${nps > 0 ? '+' : ''}${nps}`,
      promotersPct: pct(p),
      passivesPct: pct(pa),
      detractorsPct: pct(d),
      level: tui('nps-calculator', locale, levelKey, levelFb),
    }
  },
  chart: {
    kind: 'gauge',
    title: 'NPS on the -100 to +100 scale',
    valueKey: 'npsScore',
    min: -100,
    max: 100,
    zones: [
      { upTo: 0, color: 'var(--chart-ink)', label: 'Negative' },
      { upTo: 30, color: 'var(--chart-amber)', label: 'Good' },
      { upTo: 70, color: 'var(--chart-coral)', label: 'Great' },
      { upTo: 100, color: 'var(--chart-teal)', label: 'Excellent' },
    ],
    formatValue: (n) => `${n > 0 ? '+' : ''}${Math.round(n)}`,
  },
  note: '📊 Ask "How likely are you to recommend us? (0-10)". Bain\u2019s reading: 0-30 good, 31-70 great, 71+ excellent; below zero means detractors outnumber promoters. Passives count in the denominator but swing no score — NPS rounds to a whole number.',
})
