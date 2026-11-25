'use client'

import { useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { ResultActions } from '../ResultActions'
import { CopyButton } from '@/components/CopyButton'
import { useApp } from '@/components/providers/AppProviders'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { getCalculatorSample } from '@/lib/tool-samples'
import { GraphqlFormatterL10n } from '@/lib/i18n/tools-l10n/graphql-formatter'
import { txtVars, outVars, selVars } from './batch32Tools.shared'

// ─────────────────────────── GraphQL Formatter ───────────────────────────

type GqlTok =
  | { t: 'name' | 'num' | 'str' | 'cmt'; v: string }
  | { t: 'punct'; v: string }

function lexGql(src: string): GqlTok[] {
  const toks: GqlTok[] = []
  const n = src.length
  let i = 0
  while (i < n) {
    const c = src[i]
    if (/\s/.test(c) || c === ',') { i++; continue }
    if (c === '#') {
      const nl = src.indexOf('\n', i)
      const stop = nl === -1 ? n : nl
      toks.push({ t: 'cmt', v: src.slice(i + 1, stop).trimEnd() })
      i = stop
      continue
    }
    if (c === '"') {
      if (src.slice(i, i + 3) === '"""') {
        let j = i + 3
        while (j < n) {
          if (src[j] === '\\' && src[j + 1] === '"') { j += 2; continue }
          if (src.slice(j, j + 3) === '"""') break
          j++
        }
        if (j >= n) throw new Error(`Unterminated block string (""" … ) starting at offset ${i}`)
        toks.push({ t: 'str', v: src.slice(i, j + 3) })
        i = j + 3
        continue
      }
      let j = i + 1
      while (j < n && src[j] !== '"' && src[j] !== '\n') {
        if (src[j] === '\\') j++
        j++
      }
      if (j >= n || src[j] === '\n') throw new Error(`Unterminated string starting at offset ${i}`)
      toks.push({ t: 'str', v: src.slice(i, j + 1) })
      i = j + 1
      continue
    }
    if (src.slice(i, i + 3) === '...') { toks.push({ t: 'punct', v: '...' }); i += 3; continue }
    if (c === '$' || c === '@') {
      const m = /^[_A-Za-z][_0-9A-Za-z]*/.exec(src.slice(i + 1))
      if (!m) throw new Error(`Expected a name after "${c}" at offset ${i}`)
      toks.push({ t: 'name', v: c + m[0] })
      i += 1 + m[0].length
      continue
    }
    if ('{}()[]=|&!:'.includes(c)) { toks.push({ t: 'punct', v: c }); i++; continue }
    if (c === '-' || (c >= '0' && c <= '9')) {
      const m = /^-?(?:\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)/.exec(src.slice(i))
      if (!m || !/\d/.test(m[0])) throw new Error(`Unexpected character "${c}" at offset ${i}`)
      toks.push({ t: 'num', v: m[0] })
      i += m[0].length
      continue
    }
    const m = /^[_A-Za-z][_0-9A-Za-z]*/.exec(src.slice(i))
    if (m) { toks.push({ t: 'name', v: m[0] }); i += m[0].length; continue }
    throw new Error(`Unexpected character "${c}" at offset ${i}`)
  }
  return toks
}

function checkGqlBalance(toks: GqlTok[]): void {
  const stack: string[] = []
  const pairs: Record<string, string> = { '}': '{', ')': '(', ']': '[' }
  for (const tok of toks) {
    if (tok.t !== 'punct') continue
    if (tok.v === '{' || tok.v === '(' || tok.v === '[') stack.push(tok.v)
    else if (tok.v in pairs) {
      if (stack.pop() !== pairs[tok.v]) throw new Error(`Unbalanced "${tok.v}" — it closes nothing`)
    }
  }
  if (stack.length) throw new Error(`Unclosed "${stack[stack.length - 1]}" — the document ends before it is closed`)
}

/** 该 token 是否结束一个完整值(字段/参数/字面量),用于识别「新字段开始」与「参数边界」 */
function isGqlEnder(tok: GqlTok | null): boolean {
  if (!tok || tok.t === 'cmt') return false
  if (tok.t === 'punct') return tok.v === ')' || tok.v === ']' || tok.v === '}' || tok.v === '!'
  return true // name / num / str
}

function formatGql(toks: GqlTok[], indentWidth: number): string {
  checkGqlBalance(toks)
  const pad = (d: number) => ' '.repeat(d * indentWidth)
  let out = ''
  let line = ''
  let blockDepth = 0
  let inline = 0 // ( ) [ ] 以及括号内的输入对象 {}
  const braceStack: boolean[] = [] // true = 块级 {}
  let prev: GqlTok | null = null
  const flush = () => {
    if (line.trim()) out += `${out ? '\n' : ''}${pad(blockDepth)}${line.trim()}`
    line = ''
  }
  for (const tok of toks) {
    if (tok.t === 'cmt') {
      flush()
      out += `${out ? '\n' : ''}${pad(blockDepth)}#${tok.v}`
      prev = tok
      continue
    }
    if (tok.t === 'punct' && tok.v === '{') {
      const isBlock = inline === 0
      braceStack.push(isBlock)
      if (isBlock) {
        line += `${line.trim() ? ' ' : ''}{`
        flush()
        blockDepth++
      } else {
        line += ' {'
        inline++
      }
      prev = tok
      continue
    }
    if (tok.t === 'punct' && tok.v === '}') {
      const isBlock = braceStack.pop() ?? false
      if (isBlock) {
        flush()
        blockDepth--
        out += `${out ? '\n' : ''}${pad(blockDepth)}}`
        if (blockDepth === 0 && inline === 0) out += '\n'
      } else {
        inline--
        line += '}'
      }
      prev = tok
      continue
    }
    if (tok.t === 'punct' && (tok.v === '(' || tok.v === '[')) { inline++; line += tok.v; prev = tok; continue }
    if (tok.t === 'punct' && (tok.v === ')' || tok.v === ']')) { inline = Math.max(0, inline - 1); line += tok.v; prev = tok; continue }

    const v = tok.v
    const plainName = tok.t === 'name' && !v.startsWith('@')
    // 块内新字段/新 spread:上一 token 是完整值 → 起新行(alias 的 name 跟在 ':' 后,不受影响)
    const startsField = (plainName || (tok.t === 'punct' && v === '...'))
      && inline === 0 && blockDepth >= 1
      && isGqlEnder(prev)
      && !(prev && prev.t === 'name' && prev.v === 'on')
    // 顶层 SDL 描述字符串独占一行:"Root description" ↵ type Query {
    const descBreak = plainName && inline === 0 && blockDepth === 0 && prev?.t === 'str'
    if (startsField || descBreak) flush()
    // 括号/输入对象内:参数之间补逗号(GraphQL 里逗号是纯装饰,但这是通行排版)
    if (inline > 0 && plainName && isGqlEnder(prev) && !(prev && prev.t === 'name' && prev.v === 'on')) line += ','

    const last = line.slice(-1)
    let space: boolean
    if (!line) space = false
    else if (v === ':' || v === '!' || v === ')' || v === ']' || v === '(') space = false
    else if (last === '(' || last === '[') space = false
    else if (last === ':') space = true // first: 3 / (id: $id)
    else if (last === ',') space = true // (a: 1, b: 2)
    else if (inline > 0 && last === '{') space = false // {field: X} 输入对象首成员紧凑
    else if (prev && prev.t === 'punct' && prev.v === '...') space = !(tok.t === 'name' && v !== 'on')
    else space = true
    line += `${space ? ' ' : ''}${v}`
    prev = tok
  }
  flush()
  return out.trim()
}

function minifyGql(toks: GqlTok[]): string {
  checkGqlBalance(toks)
  let out = ''
  let prev: GqlTok | null = null
  let parenDepth = 0
  for (const tok of toks) {
    if (tok.t === 'cmt') continue
    const v = tok.v
    if (tok.t === 'punct' && (v === '(' || v === '[')) parenDepth++
    // 括号内参数边界补逗号:防止 ID!$b 这类视觉粘连(逗号本身是合法装饰)
    const comma = parenDepth > 0
      && (tok.t === 'name' || tok.t === 'num' || tok.t === 'str')
      && !(tok.t === 'name' && v.startsWith('@'))
      && isGqlEnder(prev)
    if (comma) out += ','
    if (!prev) {
      out += v
    } else {
      const space = !comma && ((tok.t !== 'punct' && prev.t !== 'punct')
        || (prev.t === 'punct' && prev.v === '...' && tok.t === 'name' && v === 'on'))
      out += `${space ? ' ' : ''}${v}`
    }
    if (tok.t === 'punct' && (v === ')' || v === ']')) parenDepth = Math.max(0, parenDepth - 1)
    prev = tok
  }
  return out
}

const DEFAULT_GQL = `# Fetch one user with their 3 latest posts
query UserProfile($id: ID!, $withPosts: Boolean! = true) {
  user(id: $id) {
    id name
    email
    posts(first: 3, orderBy: {field: CREATED_AT, direction: DESC}) @include(if: $withPosts) {
      edges { node { title publishedAt } }
      totalCount
    }
    ...UserAvatar
  }
}

fragment UserAvatar on User { avatarUrl(size: 96) }`

export function GraphqlFormatterClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tuiFromEntry(GraphqlFormatterL10n, locale, key, fb)
  const sample = getCalculatorSample('graphql-formatter')
  const [gql, setGql] = useState(sample?.gql ?? DEFAULT_GQL)
  const [indent, setIndent] = useState(2)
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')

  const run = (mode: 'format' | 'minify') => {
    setError('')
    try {
      if (gql.length > 100_000) throw new Error(L('tooLarge', 'Input is too large — the supported size is up to 100,000 characters.'))
      const toks = lexGql(gql)
      setOutput(mode === 'minify' ? minifyGql(toks) : formatGql(toks, indent))
    } catch (e) {
      setError((e as Error).message)
      setOutput('')
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="gql-in" className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('inputLabel', 'Your GraphQL')}</label>
          {sample && <button type="button" onClick={() => setGql(sample.gql)} className="btn btn-secondary px-3 py-1.5 text-xs">{L('loadSample', 'Load Sample')}</button>}
        </div>
        <textarea id="gql-in" value={gql} onChange={(e) => setGql(e.target.value)} rows={10} spellCheck={false}
          placeholder={'query { hero { name friends { name } } }'}
          className="w-full rounded-lg border p-4 font-mono text-sm outline-none transition focus:ring-2"
          style={txtVars} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => run('format')} disabled={!gql.trim()} className="btn btn-primary">{L('beautify', 'Beautify')}</button>
        <button type="button" onClick={() => run('minify')} disabled={!gql.trim()} className="btn btn-secondary">{L('minify', 'Minify')}</button>
        <label className="flex items-center gap-2 text-sm" style={{ color: 'rgb(var(--text-muted))' }}>
          {L('indentLabel', 'Indent')}
          <select value={indent} onChange={(e) => setIndent(Number(e.target.value))} aria-label={L('indentLabel', 'Indent')} className="rounded border px-2 py-1" style={selVars}>
            {[2, 4].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border-2 border-red-200 bg-red-50 p-4 font-mono text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">⚠️ {L('errPrefix', 'Cannot format — input is incomplete or invalid:')} {error}</p>
      )}
      {output && (
        <div role="status" aria-live="polite">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('outputLabel', 'Result')}</span>
            <CopyButton value={output} />
          </div>
          <pre data-code-output className="overflow-x-auto rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap" style={outVars}>{output}</pre>
        </div>
      )}
      <ResultActions summary={output} filename="query.graphql" downloadContent={output} mime="application/graphql;charset=utf-8;" disabled={!output} />
      <CalculatorNote>{L('note', '⚡ A real tokenizer — not regex line hacks: strings, block strings, # comments, directives, variables and fragments round-trip safely. Comments are kept when beautifying and dropped when minifying; commas are insignificant in GraphQL and normalized away.')}</CalculatorNote>
    </div>
  )
}
