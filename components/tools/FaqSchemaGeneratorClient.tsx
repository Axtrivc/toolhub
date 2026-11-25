'use client'

import { makeTextTool } from './makeTextTool'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { FaqSchemaGeneratorL10n } from '@/lib/i18n/tools-l10n/faq-schema-generator'

/**
 * 第三十三批(B13 电子与音频)工具:
 *  - 文本变换(makeTextTool):faq-schema-generator、number-to-words-converter
 *  - 自定义 client:resistor-color-code-calculator、tone-generator、bpm-tap-counter
 * (本批 4 个 makeCalculatorClient 计算器在 components/calculators/batch33Calculators.tsx)
 */

// ══════════════════ FAQ Schema Generator(makeTextTool)══════════════════

export const FaqSchemaGeneratorClient = makeTextTool({
  slug: 'faq-schema-generator',
  l10n: FaqSchemaGeneratorL10n,
  inputLabel: 'Questions and answers (one pair per block)',
  outputLabel: 'FAQPage JSON-LD code',
  placeholder: 'First line: the question. Following lines: the answer.\n\nLeave a blank line between pairs.',
  defaultInput:
    'Do you offer free shipping?\nYes, orders over $50 ship free within the continental US in 3-5 business days.\n\nWhat is your return policy?\nWe accept returns within 30 days of delivery in original condition for a full refund.',
  maxInputChars: 20000,
  transform: (input, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(FaqSchemaGeneratorL10n, locale, k, fb)
    const blocks = input
      .split(/\n\s*\n/)
      .map((b) => b.trim())
      .filter(Boolean)
    const pairs: { q: string; a: string }[] = []
    for (const block of blocks) {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)
      if (lines.length < 2) continue
      // 前缀剥离要求显式分隔符(: . - )):占位符引导的主用法是纯文本首行问题/
      // 答案,分隔符可选会把 "Quick question…" / "All orders…" 的首字母静默吃掉,
      // 生成与页面可见内容不一致的 JSON-LD 文本(Google 要求 schema 与页面一致)。
      const q = lines[0].replace(/^(Q(?:uestion)?)\s*[:.\-)]\s*/i, '').trim()
      const a = lines
        .slice(1)
        .join(' ')
        .replace(/^(A(?:nswer)?)\s*[:.\-)]\s*/i, '')
        .trim()
      if (q && a) pairs.push({ q, a })
    }
    if (pairs.length === 0) {
      return L(
        'errParse',
        '⚠️ No valid Q&A pair found — each block needs the question on the first line and at least one answer line, with blank lines between blocks.',
      )
    }
    // 与站内 lib/faq-jsonld.ts 同构的 FAQPage 结构
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: pairs.map((p) => ({
        '@type': 'Question',
        name: p.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: p.a,
        },
      })),
    }
    return (
      '<script type="application/ld+json">\n' + JSON.stringify(jsonLd, null, 2) + '\n</script>'
    )
  },
  note: '🧩 Paste the generated <script> into your page head or before </body>. Google requires the same Q&A to be visible on the page — schema-only FAQs risk a manual action. Since August 2023 FAQ rich results show mostly for authoritative government and health sites, but valid markup still helps other engines and AI crawlers understand your page.',
})
