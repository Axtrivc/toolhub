'use client'

import { makeTextTool } from '../tools/makeTextTool'
import { sortLinesL10n } from '@/lib/i18n/tools-l10n/sort-lines'

export const SortLinesClient = makeTextTool({
  slug: 'sort-lines',
  l10n: sortLinesL10n,
  inputLabel: 'List (one item per line)',
  outputLabel: 'Sorted',
  defaultInput: 'cherry\napple\ndate\nbanana',
  transform: (t) => {
    // 可选排序指令:列表末尾追加 " ||| numeric"(按数值自然排序)/ " ||| desc"(降序)
    // / " ||| numeric,desc";尾段不是合法指令时整段按列表处理,无指令保持默认(字母升序)
    let body = t
    let numeric = false
    let desc = false
    const i = t.lastIndexOf('|||')
    if (i !== -1) {
      const words = t
        .slice(i + 3)
        .trim()
        .toLowerCase()
        .split(',')
        .map((w) => w.trim())
        .filter(Boolean)
      if (words.length > 0 && words.every((w) => w === 'numeric' || w === 'desc')) {
        body = t.slice(0, i)
        numeric = words.includes('numeric')
        desc = words.includes('desc')
      }
    }
    const cmp = (a: string, b: string) => a.localeCompare(b, undefined, numeric ? { numeric: true } : undefined)
    return body
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .sort((a, b) => (desc ? cmp(b, a) : cmp(a, b)))
      .join('\n')
  },
  note: '🔤 Sorts lines alphabetically. Empty lines are removed. Equal lines keep their original relative order (stable sort). Optional instructions after " ||| ": numeric (natural number order, e.g. 9 before 10), desc (Z → A), or "numeric,desc".',
})
