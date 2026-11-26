import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

/**
 * Derive English canonical tool dates from full Git history. Read per-tool articles,
 * routes, dedicated clients and individual English metadata, FAQ and formula records.
 * Locale-only dictionaries have no separate canonical URL. See .lastmod-ignore-revs
 * for reviewed presentation/maintenance commits. A shallow checkout uses the manifest.
 */
const root = process.cwd()
const outFile = path.join(root, 'lib/generated/tool-lastmod.json')
const toolsDir = path.join(root, 'app/tools')

function git(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
}

function skip(reason) {
  console.log(`[tool-lastmod] ${reason}; keeping committed ${path.relative(root, outFile)}`)
  process.exit(0)
}

try {
  if (git(['rev-parse', '--is-shallow-repository']).trim() !== 'false') skip('shallow git history')
} catch {
  skip('git history unavailable')
}

const slugs = fs.readdirSync(toolsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(toolsDir, entry.name, 'page.tsx')))
  .map((entry) => entry.name)
  .sort()

function resolveModule(spec) {
  const base = path.join(root, spec.replace(/^@\//, ''))
  for (const candidate of [`${base}.tsx`, `${base}.ts`, path.join(base, 'index.tsx'), path.join(base, 'index.ts')]) {
    if (fs.existsSync(candidate)) return path.relative(root, candidate).split(path.sep).join('/')
  }
  return null
}

const componentImports = new Map()
const importers = new Map()
for (const slug of slugs) {
  const source = fs.readFileSync(path.join(toolsDir, slug, 'page.tsx'), 'utf8')
  const files = [...source.matchAll(/from\s+'(@\/components\/[^']+)'/g)]
    .map((match) => resolveModule(match[1]))
    .filter(Boolean)
  componentImports.set(slug, files)
  for (const file of files) importers.set(file, (importers.get(file) ?? 0) + 1)
}

// Locale switches have one English canonical. Compare the English article and each
// shared registry entry separately so a translation or another tool's FAQ cannot
// refresh hundreds of dates. Read historical source as data, never execute it.
const ignoreFile = path.join(root, '.lastmod-ignore-revs')
const ignored = new Set()
if (fs.existsSync(ignoreFile)) {
  for (const line of fs.readFileSync(ignoreFile, 'utf8').split(/\r?\n/)) {
    const hash = line.split('#')[0].trim()
    if (!hash) continue
    if (!/^[a-f0-9]{40}$/i.test(hash)) throw new Error('Expected a full commit hash in .lastmod-ignore-revs: ' + hash)
    ignored.add(hash.toLowerCase())
  }
}

// Before the bundle split these three modules each served one tool. Keep their
// history attached to that tool when its route imports the new filename.
const owners = new Map([
  ['components/tools/batch27Tools.tsx', 'shoe-size-converter'],
  ['components/tools/batch29Tools.tsx', 'generator-wattage-calculator'],
  ['components/tools/batch30Tools.tsx', 'gps-coordinate-converter'],
])
for (const [slug, files] of componentImports) {
  for (const file of files) if (importers.get(file) === 1) owners.set(file, slug)
}
// The mass converter's English unit labels lived inside a shared batch before
// the split. Track just its declaration so edits to neighboring tools stay local.
const legacyWeight = 'components/calculators/batch2Clients.tsx'
const registryNames = new Map([
  ['lib/tools.ts', 'tools'],
  ['lib/tool-faqs.ts', 'toolFaqs'],
  ['lib/tool-formulas.ts', 'toolFormulas'],
])
const editorialFields = new Set(['name', 'title', 'description', 'h1', 'shortIntro', 'titleLongTail', 'descriptionLongTail', 'published'])
const printer = ts.createPrinter({ removeComments: true })
const zero = /^0+$/
const snapshots = new Map()

function readSnapshot(file, hash, blobs) {
  if (zero.test(hash)) return new Map()
  const key = file + ':' + hash
  if (snapshots.has(key)) return snapshots.get(key)
  const source = ts.createSourceFile(file, blobs.get(hash), ts.ScriptTarget.Latest, true)
  const declarations = source.statements.filter(ts.isVariableStatement).flatMap(s => [...s.declarationList.declarations])
  const render = node => printer.printNode(ts.EmitHint.Unspecified, node, source)
  const result = new Map()
  const registry = registryNames.get(file)
  if (file === legacyWeight) {
    const entry = declarations.find(d => d.name.getText(source) === 'WeightConverterClient')
    if (entry?.initializer) result.set('weight-converter', render(entry.initializer))
  } else if (!registry) {
    const slug = owners.get(file) ?? file.split('/')[2]
    const english = file.endsWith('/content.tsx') && declarations.find(d => d.name.getText(source) === 'en')?.initializer
    result.set(slug, english ? render(english) : render(source))
  } else {
    const value = declarations.find(d => d.name.getText(source) === registry)?.initializer
    if (value && ts.isArrayLiteralExpression(value)) {
      for (const entry of value.elements.filter(ts.isObjectLiteralExpression)) {
        const fields = entry.properties.filter(ts.isPropertyAssignment)
        const slug = fields.find(f => f.name.getText(source) === 'slug')?.initializer.text
        if (slug) result.set(slug, JSON.stringify(fields.filter(f => editorialFields.has(f.name.getText(source)))
          .map(f => [f.name.getText(source), f.initializer.text ?? render(f.initializer)]).sort()))
      }
    } else if (value && ts.isObjectLiteralExpression(value)) {
      for (const field of value.properties.filter(ts.isPropertyAssignment)) result.set(field.name.text, render(field.initializer))
    }
  }
  snapshots.set(key, result)
  return result
}

const dates = new Map()
function mark(slug, date) {
  if (date > (dates.get(slug) ?? '')) dates.set(slug, date)
}
const history = git(['log', '--no-merges', '--raw', '--no-renames', '--no-abbrev', '--format=@@%H %at', '--',
  'app/tools', 'components', ...registryNames.keys()])
// Batch object reads per revision. On Windows, spawning Git per article is considerably slower.
for (const revision of history.split('@@').filter(Boolean)) {
  const [header, ...lines] = revision.split('\n')
  const [hash, timestamp] = header.split(' ')
  if (ignored.has(hash)) continue
  const date = new Date(Number(timestamp) * 1000).toISOString().slice(0, 10)
  const changes = []
  const needed = new Set()
  for (const line of lines) {
    if (!line.startsWith(':')) continue
    const [change, file] = line.split('\t')
    const slug = file.match(/^app\/tools\/([^/]+)\//)?.[1] ?? owners.get(file)
    if (!slug && file !== legacyWeight && !registryNames.has(file)) continue
    if (slug && dates.get(slug) >= date) continue
    if (!/\.[jt]sx?$/.test(file)) continue
    const [, , oldHash, newHash] = change.split(' ')
    changes.push({ file, oldHash, newHash })
    for (const id of [oldHash, newHash]) {
      if (!zero.test(id) && !snapshots.has(file + ':' + id)) needed.add(id)
    }
  }
  const blobs = new Map()
  if (needed.size) {
    const buffer = execFileSync('git', ['cat-file', '--batch'], {
      cwd: root, input: [...needed].join('\n') + '\n', maxBuffer: 256 * 1024 * 1024,
    })
    let offset = 0
    for (const id of needed) {
      const end = buffer.indexOf(10, offset)
      const [actual, type, bytes] = buffer.toString('ascii', offset, end).split(' ')
      if (actual !== id || type !== 'blob') throw new Error('Missing Git blob: ' + id)
      const limit = end + 1 + Number(bytes)
      blobs.set(id, buffer.toString('utf8', end + 1, limit))
      offset = limit + 1
    }
  }
  for (const { file, oldHash, newHash } of changes) {
    const before = readSnapshot(file, oldHash, blobs)
    const after = readSnapshot(file, newHash, blobs)
    for (const name of new Set([...before.keys(), ...after.keys()])) {
      if (before.get(name) !== after.get(name)) mark(name, date)
    }
  }
}

const manifest = {}
const missing = []
for (const slug of slugs) {
  if (dates.has(slug)) manifest[slug] = dates.get(slug)
  else missing.push(slug)
}

fs.mkdirSync(path.dirname(outFile), { recursive: true })
fs.writeFileSync(outFile, `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`[tool-lastmod] wrote ${Object.keys(manifest).length} tool dates to ${path.relative(root, outFile)}`)
if (missing.length) console.log(`[tool-lastmod] no committed history for: ${missing.join(', ')}`)
