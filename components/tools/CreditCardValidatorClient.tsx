'use client'

import { makeTextTool } from './makeTextTool'
import { CreditCardValidatorL10n } from '@/lib/i18n/tools-l10n/credit-card-validator'

// ─────────────────────────── Credit Card Validator (Luhn + IIN) ───────────────────────────

interface CardBrand { name: string; test: (d: string) => boolean; lengths: number[] }

const CARD_BRANDS: CardBrand[] = [
  { name: 'Visa', test: (d) => d.startsWith('4'), lengths: [13, 16, 19] },
  { name: 'Mastercard', test: (d) => /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/.test(d), lengths: [16] },
  { name: 'American Express', test: (d) => /^3[47]/.test(d), lengths: [15] },
  { name: 'Discover', test: (d) => /^(6011|64[4-9]|65|622(12[6-9]|1[3-9]\d|[2-8]\d\d|9[01]\d|92[0-5]))/.test(d), lengths: [16, 17, 18, 19] },
  { name: 'JCB', test: (d) => /^(352[89]|35[3-8]\d)/.test(d), lengths: [16, 17, 18, 19] },
  { name: 'Diners Club', test: (d) => /^3(0[0-5]|09[5-9]|6|8|9)/.test(d), lengths: [14, 16, 17, 18, 19] },
  { name: 'UnionPay', test: (d) => /^62/.test(d), lengths: [16, 17, 18, 19] },
]

function luhnCheck(digits: string): boolean {
  let sum = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48
    if (double) { n *= 2; if (n > 9) n -= 9 }
    sum += n
    double = !double
  }
  return sum % 10 === 0
}

function groupCard(digits: string): string {
  if (/^3[47]/.test(digits) && digits.length === 15) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 10)} ${digits.slice(10)}`
  }
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim()
}

function validateCardNumber(input: string): string {
  const cleaned = input.replace(/[\s-]/g, '')
  if (!cleaned) return ''
  if (!/^\d{12,19}$/.test(cleaned)) {
    return `⚠️ Not card-number-shaped: after stripping spaces and dashes it must be 12-19 digits (got ${cleaned.replace(/\D/g, '').length} digit${cleaned.replace(/\D/g, '').length === 1 ? '' : 's'}${cleaned.length > 32 ? ', input too long' : ''}).`
  }
  const brand = CARD_BRANDS.find((b) => b.test(cleaned))
  const luhnOk = luhnCheck(cleaned)
  const lines = [
    `Formatted:  ${groupCard(cleaned)}`,
    `Brand:      ${brand ? brand.name : 'Unrecognized IIN range (card is valid elsewhere in the world — only Visa/MC/Amex/Discover/JCB/Diners/UnionPay prefixes are cataloged)'}`,
    `Length:     ${cleaned.length} digits${brand ? ` (${brand.name} expects ${brand.lengths.join(' or ')})` : ''}`,
    `Luhn:       ${luhnOk ? 'checksum PASS ✓' : 'checksum FAIL ✗'}`,
  ]
  if (brand && brand.lengths.includes(cleaned.length) && luhnOk) {
    lines.push('', `✅ Structurally valid ${brand.name} number — well-formed, not proof the account exists.`)
  } else if (brand && !brand.lengths.includes(cleaned.length)) {
    lines.push('', `❌ Prefix says ${brand.name} but the length is wrong for that brand (expected ${brand.lengths.join(' or ')}).`)
  } else if (!luhnOk) {
    lines.push('', '❌ Luhn checksum does not total to a multiple of 10 — a digit is missing, extra, or mistyped.')
  } else {
    lines.push('', `✅ Passes Luhn with a plausible length, but the prefix is not in the cataloged IIN ranges.`)
  }
  return lines.join('\n')
}

export const CreditCardValidatorClient = makeTextTool({
  slug: 'credit-card-validator',
  l10n: CreditCardValidatorL10n,
  inputLabel: 'Card number',
  outputLabel: 'Validation result',
  defaultInput: '4111 1111 1111 1111',
  maxInputChars: 2000,
  showStats: false,
  transform: (t) => validateCardNumber(t),
  note: '🔒 Format check only: Luhn checksum plus brand prefix/length rules, computed entirely in your browser. "Valid" means well-formed — it says nothing about whether the account exists, and nothing is ever sent anywhere.',
})
