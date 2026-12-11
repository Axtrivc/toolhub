#!/usr/bin/env node
/**
 * LLM 价格漂移检查(由 .github/workflows/data-freshness.yml 每周运行)
 *
 * 读 lib/model-pricing.ts 里的价格表,对比 OpenRouter 公开模型列表
 * (https://openrouter.ai/api/v1/models,无需 key),输出 Markdown 报告:
 *   1. 价格不一致的条目(只作提示:OpenRouter 有时显示第三方托管价,以厂商官方为准)
 *   2. 跟踪厂商在 PRICING_CHECKED 之后上架的新模型
 *   3. 距上次核对超过 45 天的提醒
 * 有需要处理的内容时退出码为 1(工作流据此开 / 更新 issue)。不改任何文件。
 *
 * 用法: node scripts/check-llm-prices.mjs [--out report.md]
 */
import { readFileSync, writeFileSync } from 'node:fs'

const SRC = readFileSync(new URL('../lib/model-pricing.ts', import.meta.url), 'utf8')
const checked = SRC.match(/PRICING_CHECKED\s*=\s*'([\d-]+)'/)?.[1] ?? '1970-01-01'

const PROVIDERS = {
  OpenAI: 'openai', Anthropic: 'anthropic', Google: 'google', DeepSeek: 'deepseek', xAI: 'x-ai',
  Moonshot: 'moonshotai', Alibaba: 'qwen', Zhipu: 'z-ai', Mistral: 'mistralai',
}

// 解析表格:provider 块 + 每行 { id, label, inputPer1M, outputPer1M }
const rows = []
for (const block of SRC.split(/provider:\s*'/).slice(1)) {
  const provider = block.slice(0, block.indexOf("'"))
  for (const m of block.matchAll(/label:\s*'([^']+)',\s*inputPer1M:\s*([\d.]+),\s*outputPer1M:\s*([\d.]+)/g)) {
    rows.push({ provider, label: m[1], input: +m[2], output: +m[3] })
  }
}

const res = await fetch('https://openrouter.ai/api/v1/models')
if (!res.ok) { console.error(`OpenRouter ${res.status}`); process.exit(2) }
const models = (await res.json()).data.filter((m) => !/:(batch|tee|free|thinking)$/.test(m.id))

const norm = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/^[^:]+:\s*/, '').replace(/[^a-z0-9.]+/g, ' ').trim()
const per1M = (v) => Math.round(Number(v) * 1e6 * 1000) / 1000

// 已确认的差异:OpenRouter 显示的是第三方托管价,厂商官方价已核对(2026-12-11)。
// OpenRouter 价格再变化时仍会报出来。
const KNOWN_OR_PRICES = {
  'google/gemini-3.8-flash': [0.825, 4.125],
  'moonshotai/kimi-k3.1-pro': [0.253, 8.1],
  'qwen/qwen4-max': [1.425, 4.275],
}

const diffs = []
const unmatched = []
for (const r of rows) {
  if (/\((off-)?peak\)/.test(r.label)) continue // DeepSeek 峰谷价 OpenRouter 不区分,跳过
  const prefix = PROVIDERS[r.provider]
  const hit = models.find((m) => m.id.startsWith(prefix + '/') && norm(m.name) === norm(r.label))
  if (!hit) { unmatched.push(r.label); continue }
  const i = per1M(hit.pricing.prompt), o = per1M(hit.pricing.completion)
  const known = KNOWN_OR_PRICES[hit.id]
  if (known && known[0] === i && known[1] === o) continue
  if (Math.abs(i - r.input) > 0.005 || Math.abs(o - r.output) > 0.005) {
    diffs.push(`| ${r.label} | $${r.input} / $${r.output} | $${i} / $${o} | \`${hit.id}\` |`)
  }
}

const since = Date.parse(checked) / 1000
const prefixes = Object.values(PROVIDERS)
const fresh = models
  .filter((m) => m.created > since && prefixes.some((p) => m.id.startsWith(p + '/')))
  .sort((a, b) => b.created - a.created)
  .map((m) => `| ${new Date(m.created * 1000).toISOString().slice(0, 10)} | ${m.name} | $${per1M(m.pricing.prompt)} / $${per1M(m.pricing.completion)} | \`${m.id}\` |`)

const ageDays = Math.floor((Date.now() - Date.parse(checked)) / 86400000)
const out = [`# LLM 价格表检查(上次核对 ${checked},已过 ${ageDays} 天)`, '']
if (diffs.length) out.push('## 价格与 OpenRouter 不一致(以厂商官方定价页为准)', '', '| 模型 | 表内 输入/输出 | OpenRouter | id |', '|---|---|---|---|', ...diffs, '')
if (fresh.length) out.push(`## ${checked} 之后上架的新模型`, '', '| 上架 | 模型 | 输入/输出 | id |', '|---|---|---|---|', ...fresh, '')
if (unmatched.length) out.push('## OpenRouter 上找不到的条目(可能已下架或改名)', '', ...unmatched.map((l) => `- ${l}`), '')
if (ageDays > 45) out.push(`> 价格表已 ${ageDays} 天未核对,建议更新 lib/model-pricing.ts 并改 PRICING_CHECKED。`, '')

const needsAction = diffs.length > 0 || fresh.length > 0 || unmatched.length > 0 || ageDays > 45
if (!needsAction) out.push('一切正常,无需处理。')
const md = out.join('\n')
const i = process.argv.indexOf('--out')
if (i > 0) writeFileSync(process.argv[i + 1], md)
console.log(md)
process.exit(needsAction ? 1 : 0)
