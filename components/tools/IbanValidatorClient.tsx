'use client'

import { makeTextTool } from './makeTextTool'
import { IbanValidatorL10n } from '@/lib/i18n/tools-l10n/iban-validator'

// ─────────────────────────── IBAN Validator (mod-97) ───────────────────────────

/** 官方 IBAN 注册表:国家代码 → [英文国名, 总长度](89 国,与 Wikipedia/SWIFT 官方清单对齐) */
const IBAN_REGISTRY: Record<string, [string, number]> = {
  AL: ['Albania', 28], AD: ['Andorra', 24], AT: ['Austria', 20], AZ: ['Azerbaijan', 28], BH: ['Bahrain', 22],
  BY: ['Belarus', 28], BE: ['Belgium', 16], BA: ['Bosnia and Herzegovina', 20], BI: ['Burundi', 27], BR: ['Brazil', 29],
  BG: ['Bulgaria', 22], CR: ['Costa Rica', 22], HR: ['Croatia', 21], CY: ['Cyprus', 28], CZ: ['Czech Republic', 24],
  DK: ['Denmark', 18], DJ: ['Djibouti', 27], DO: ['Dominican Republic', 28], EG: ['Egypt', 29], SV: ['El Salvador', 28],
  EE: ['Estonia', 20], FO: ['Faroe Islands', 18], FK: ['Falkland Islands', 18], FI: ['Finland', 18], FR: ['France', 27],
  GE: ['Georgia', 22], DE: ['Germany', 22], GI: ['Gibraltar', 23], GR: ['Greece', 27], GL: ['Greenland', 18],
  GT: ['Guatemala', 28], HN: ['Honduras', 28], HU: ['Hungary', 28], IS: ['Iceland', 26], IQ: ['Iraq', 23],
  IE: ['Ireland', 22], IL: ['Israel', 23], IT: ['Italy', 27], JO: ['Jordan', 30], KZ: ['Kazakhstan', 20],
  XK: ['Kosovo', 20], KW: ['Kuwait', 30], LV: ['Latvia', 21], LB: ['Lebanon', 28], LC: ['Saint Lucia', 32],
  LI: ['Liechtenstein', 21], LT: ['Lithuania', 20], LU: ['Luxembourg', 20], LY: ['Libya', 25], MT: ['Malta', 31],
  MR: ['Mauritania', 27], MU: ['Mauritius', 30], MC: ['Monaco', 27], MD: ['Moldova', 24], ME: ['Montenegro', 22],
  MN: ['Mongolia', 20], NL: ['Netherlands', 18], NI: ['Nicaragua', 28], MK: ['North Macedonia', 19], NO: ['Norway', 15],
  OM: ['Oman', 23], PK: ['Pakistan', 24], PS: ['Palestine', 29], PL: ['Poland', 28], PT: ['Portugal', 25],
  QA: ['Qatar', 29], RO: ['Romania', 24], RU: ['Russia', 33], SM: ['San Marino', 27], SA: ['Saudi Arabia', 24],
  RS: ['Serbia', 22], SC: ['Seychelles', 31], SD: ['Sudan', 18], SK: ['Slovakia', 24], SI: ['Slovenia', 19],
  SO: ['Somalia', 23], ST: ['São Tomé and Príncipe', 25], ES: ['Spain', 24], SE: ['Sweden', 24], CH: ['Switzerland', 21],
  TL: ['Timor-Leste', 23], TN: ['Tunisia', 24], TR: ['Turkey', 26], UA: ['Ukraine', 29], AE: ['United Arab Emirates', 23],
  GB: ['United Kingdom', 22], VA: ['Vatican City', 22], VG: ['British Virgin Islands', 24], YE: ['Yemen', 30],
}

function validateIban(input: string): string {
  const cleaned = input.toUpperCase().replace(/[\s-]/g, '')
  if (!cleaned) return ''
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(cleaned)) {
    return `⚠️ Not IBAN-shaped: expecting 2 country letters + 2 check digits + BBAN (got "${cleaned.slice(0, 24)}${cleaned.length > 24 ? '…' : ''}", ${cleaned.length} characters).`
  }
  const cc = cleaned.slice(0, 2)
  const checkDigits = cleaned.slice(2, 4)
  const entry = IBAN_REGISTRY[cc]
  const lines = [`Formatted:  ${cleaned.replace(/(.{4})(?=.)/g, '$1 ').trim()}`, `Country:    ${entry ? `${cc} — ${entry[0]}` : `${cc} (not in the IBAN registry this tool catalogs)`}`]
  if (!entry) {
    lines.push('', `⚠️ Length and checksum cannot be verified without a registry entry for ${cc}.`)
    return lines.join('\n')
  }
  lines.push(`Length:     ${cleaned.length} of ${entry[1]} characters${cleaned.length === entry[1] ? ' ✓' : ''}`)
  if (cleaned.length !== entry[1]) {
    lines.push('', `❌ Wrong length for ${cc}: IBANs from ${entry[0]} are exactly ${entry[1]} characters (this one is ${cleaned.length}).`)
    return lines.join('\n')
  }
  if (checkDigits === '00' || checkDigits === '01' || checkDigits === '99') {
    lines.push('', `❌ Check digits ${checkDigits} are reserved-invalid under ISO 13616 (valid range is 02-98).`)
    return lines.join('\n')
  }
  // ISO 7064 MOD 97-10:把前 4 位挪到末尾,字母转数字(A=10…Z=35),整串 mod 97 应为 1
  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4)
  let rem = 0
  for (const ch of rearranged) {
    const n = ch >= '0' && ch <= '9' ? ch.charCodeAt(0) - 48 : ch.charCodeAt(0) - 55
    rem = (rem * (n > 9 ? 100 : 10) + n) % 97
  }
  lines.push(`mod-97:      remainder ${rem}${rem === 1 ? ' ✓' : ''}`)
  if (rem === 1) {
    lines.push('', `✅ Valid ${entry[0]} IBAN — country length matches and the ISO 7064 checksum passes. Checksum validity does not prove the account exists.`)
  } else {
    lines.push('', `❌ Checksum fails: remainder is ${rem}, must be exactly 1. A character is wrong, dropped, or extra.`)
  }
  return lines.join('\n')
}

export const IbanValidatorClient = makeTextTool({
  slug: 'iban-validator',
  l10n: IbanValidatorL10n,
  inputLabel: 'IBAN',
  outputLabel: 'Validation result',
  defaultInput: 'GB82 WEST 1234 5698 7654 32',
  maxInputChars: 2000,
  showStats: false,
  transform: (t) => validateIban(t),
  note: '🏦 Checks structure only: country length from the official IBAN registry plus the ISO 7064 mod-97 checksum, in your browser. A passing checksum means the IBAN is well-formed — it cannot confirm the account exists or accepts payments.',
})
