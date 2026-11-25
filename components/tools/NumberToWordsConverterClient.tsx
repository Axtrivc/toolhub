'use client'

import { makeTextTool } from './makeTextTool'
import { tuiFromEntry } from '@/lib/i18n/tool-l10n-core'
import { NumberToWordsConverterL10n } from '@/lib/i18n/tools-l10n/number-to-words-converter'

// ══════════════════ Number to Words Converter(makeTextTool)══════════════════

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

const SCALES = ['', 'thousand', 'million', 'billion', 'trillion']

const ORD_ONES = ['zeroth', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth']

const ORD_TENS = ['', '', 'twentieth', 'thirtieth', 'fortieth', 'fiftieth', 'sixtieth', 'seventieth', 'eightieth', 'ninetieth']

/** 0-999 → 单词(美式,无 "and") */
function threeDigits(n: number): string {
  let s = ''
  if (n >= 100) {
    s += ONES[Math.floor(n / 100)] + ' hundred'
    n %= 100
    if (n > 0) s += ' '
  }
  if (n >= 20) {
    s += TENS[Math.floor(n / 10)]
    if (n % 10 > 0) s += '-' + ONES[n % 10]
  } else if (n > 0) {
    s += ONES[n]
  }
  return s
}

/** 纯数字串(无符号)→ 基数单词;超过 999 万亿返回 null(按 3 位分组,免浮点误差) */
function intToWords(intStr: string): string | null {
  const cleaned = intStr.replace(/^0+/, '') || '0'
  if (cleaned === '0') return 'zero'
  if (cleaned.length > 15) return null
  const groups: number[] = []
  for (let i = cleaned.length; i > 0; i -= 3) {
    groups.push(parseInt(cleaned.slice(Math.max(0, i - 3), i), 10))
  }
  if (groups.length > SCALES.length) return null
  const parts: string[] = []
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue
    parts.push(threeDigits(groups[i]) + (i > 0 ? ' ' + SCALES[i] : ''))
  }
  return parts.join(' ')
}

/** 0 ≤ n ≤ 999,999,999,999,999 的整数 → 序数单词 */
function ordinalWords(n: number): string | null {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999_999_999) return null
  if (n === 0) return 'zeroth'
  const lastTwo = n % 100
  if (lastTwo === 0) return intToWords(String(n)) + 'th' // one hundredth / one thousandth / one millionth
  const head = n - lastTwo
  const ordLast =
    lastTwo < 20
      ? ORD_ONES[lastTwo]
      : lastTwo % 10 === 0
        ? ORD_TENS[Math.floor(lastTwo / 10)]
        : TENS[Math.floor(lastTwo / 10)] + '-' + ORD_ONES[lastTwo % 10]
  return (head > 0 ? intToWords(String(head)) + ' ' : '') + ordLast
}

export const NumberToWordsConverterClient = makeTextTool({
  slug: 'number-to-words-converter',
  l10n: NumberToWordsConverterL10n,
  inputLabel: 'Numbers (one per line)',
  outputLabel: 'In English words (cardinal + ordinal)',
  placeholder: '42\n1,234\n-7\n3.14159',
  defaultInput: '42\n1,234\n1000000\n-7\n3.14159\n21',
  maxInputChars: 5000,
  transform: (input, locale) => {
    const L = (k: string, fb: string) => tuiFromEntry(NumberToWordsConverterL10n, locale, k, fb)
    return input
      .split(/\r?\n/)
      .map((line) => {
        const t = line.trim()
        if (t === '') return ''
        // 三语文案承诺 $ 与 % 均被剥离(note/l10n):字符类必须含 %,否则
        // 粘贴 "50%" 会走到「不是数字」分支,与文案不符
        const cleaned = t.replace(/[$,\s%]/g, '')
        if (!/^[+-]?\d+(\.\d+)?$/.test(cleaned)) {
          return `${t} → ⚠️ ${L('errNotNumber', 'not a number')}`
        }
        const neg = cleaned.startsWith('-')
        const unsigned = cleaned.replace(/^[+-]/, '')
        const [ip, dp] = unsigned.split('.')
        const intW = intToWords(ip || '0')
        if (intW === null) {
          return `${t} → ⚠️ ${L('errRange', 'out of range (max 999 trillion)')}`
        }
        let words = intW
        if (dp) words += ' point ' + dp.split('').map((d) => ONES[+d]).join(' ')
        const withSign = neg ? `negative ${words}` : words
        let ord = '—'
        if (!dp && !neg) {
          const ordW = ordinalWords(parseInt(ip, 10))
          ord = ordW ?? `⚠️ ${L('errRange', 'out of range (max 999 trillion)')}`
        }
        return `${t} → ${withSign}${ord !== '—' ? ` (ordinal: ${ord})` : ''}`
      })
      .join('\n')
  },
  note: '🔢 Handles trillions, decimals, negatives, and pasted commas ($ and % are stripped too). Compound numbers 21-99 take a hyphen (twenty-one); American style omits "and". Every line shows the cardinal and the ordinal form.',
})
