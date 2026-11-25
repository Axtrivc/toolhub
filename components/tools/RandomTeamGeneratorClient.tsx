'use client'

import { useMemo, useState } from 'react'
import { CalculatorField, CalculatorNote } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { randInt } from './batch14FunTools.shared'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { RandomTeamGeneratorL10n } from '@/lib/i18n/tools-l10n/random-team-generator'

const tui = makeRegistryTui({ 'random-team-generator': RandomTeamGeneratorL10n })

// ── 随机分组 ──
function shuffled<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function RandomTeamGeneratorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('random-team-generator', locale, key, fb)
  // 冷启动示例(B2):与占位符同一组名字预填,首开点一次 Generate 即看到分组效果
  const SAMPLE_NAMES = 'Ada\nGrace\nLinus\nMargaret\nKen\nBarbara'
  const [namesText, setNamesText] = useState(SAMPLE_NAMES)
  const [teamCount, setTeamCount] = useState('2')
  const [teams, setTeams] = useState<string[][]>([])

  const names = useMemo(() => namesText.split(/\r?\n/).map((x) => x.trim()).filter(Boolean), [namesText])

  const generate = () => {
    const k = Math.min(Math.max(Math.round(Number(teamCount) || 2), 2), 10)
    const pool = shuffled(names)
    const out: string[][] = Array.from({ length: k }, () => [])
    // 均衡分配:按序轮流放入,保证各队差 ≤1
    pool.forEach((name, i) => out[i % k].push(name))
    setTeams(out)
  }

  return (
    <div className="space-y-5">
      {/* D3 单按钮工具回车提交(Enter 在 textarea 内仍是换行,不会误触发) */}
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); generate() }}>
        <div>
          <label htmlFor="rt-names" className="mb-2 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('namesLabel', 'Names — one per line')}</label>
          <textarea id="rt-names" value={namesText} onChange={(e) => setNamesText(e.target.value)} rows={8}
            placeholder={SAMPLE_NAMES}
            className="w-full rounded-lg border p-4 text-sm outline-none transition focus:ring-2"
            style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }} />
          {names.length > 0 && <p className="mt-1 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>{L('nNames', '{n} people entered').replace('{n}', String(names.length))}</p>}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="w-36">
            <CalculatorField id="rt-count" label={L('teamsLabel', 'Number of teams')} value={teamCount} onChange={setTeamCount} placeholder="2" />
          </div>
          <button type="submit" disabled={names.length < 2}
            className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-50">
            🎯 {L('generate', 'Generate teams')}
          </button>
          {teams.length > 0 && (
            <button type="button" onClick={generate} className="btn btn-secondary">🔁 {L('reshuffle', 'Reshuffle')}</button>
          )}
        </div>
      </form>

      {teams.length > 0 && (
        <div role="status" aria-live="polite" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* 队数 > 人数时轮流分配会产生空队:渲染前滤掉并连续编号,避免出现空白卡片 */}
          {teams.filter((team) => team.length > 0).map((team, i) => (
            <div key={i} className="rounded-xl border p-4" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-card))' }}>
              {/* A-2:ToolLayout 只提供 h1,组件内首个标题层级应为 h2 */}
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wide" style={{ color: 'rgb(var(--text-muted))' }}>
                {L('teamN', 'Team {n}').replace('{n}', String(i + 1))}
              </h2>
              <ul className="space-y-1 text-sm" style={{ color: 'rgb(var(--text))' }}>
                {team.map((n, idx) => <li key={`${idx}-${n}`}>• {n}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
      <CalculatorNote>{L('note', '👥 Fisher-Yates shuffle with crypto-grade randomness, then round-robin dealing keeps team sizes within one of each other. First-entered names get no advantage.')}</CalculatorNote>
    </div>
  )
}
