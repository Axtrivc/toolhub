/**
 * US federal tax tables shared by the tax calculators.
 *
 * Sources:
 * - 2026: IRS Rev. Proc. 2025-32 (brackets, standard deduction, LTCG thresholds)
 * - 2027: IRS Rev. Proc. 2026-35 (brackets, standard deduction, LTCG thresholds)
 * - Social Security wage base: SSA fact sheets (2026 $184,500; 2027 $192,300)
 *
 * Bracket rows are [lower bound of taxable income, marginal rate]; the last
 * row has no upper bound.
 */

export type TaxYear = '2026' | '2027'
export type FilingStatus = 'single' | 'married' | 'hoh'
export type Brackets = [number, number][]

export const TAX_YEARS: TaxYear[] = ['2027', '2026']
export const LATEST_TAX_YEAR: TaxYear = '2027'

const RATES = [0.10, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37]
const mk = (starts: number[]): Brackets => [0, ...starts].map((s, i) => [s, RATES[i]] as [number, number])

export const ORDINARY_BRACKETS: Record<TaxYear, Record<FilingStatus, Brackets>> = {
  '2026': {
    single: mk([12400, 50400, 105700, 201775, 256225, 640600]),
    married: mk([24800, 100800, 211400, 403550, 512450, 768700]),
    hoh: mk([17700, 67450, 105700, 201750, 256200, 640600]),
  },
  '2027': {
    single: mk([12800, 52025, 109125, 208325, 264550, 661375]),
    married: mk([25600, 104050, 218250, 416650, 529100, 793650]),
    hoh: mk([18250, 69650, 109100, 208300, 264550, 661350]),
  },
}

export const STANDARD_DEDUCTION: Record<TaxYear, Record<FilingStatus, number>> = {
  '2026': { single: 16100, married: 32200, hoh: 24150 },
  '2027': { single: 16600, married: 33200, hoh: 24925 },
}

/** Long-term capital gains: taxable income up to `zeroMax` → 0%, up to `fifteenMax` → 15%, above → 20%. */
export const LTCG_THRESHOLDS: Record<TaxYear, Record<FilingStatus, { zeroMax: number; fifteenMax: number }>> = {
  '2026': {
    single: { zeroMax: 49450, fifteenMax: 545500 },
    married: { zeroMax: 98900, fifteenMax: 613700 },
    hoh: { zeroMax: 66200, fifteenMax: 579600 },
  },
  '2027': {
    single: { zeroMax: 51050, fifteenMax: 563200 },
    married: { zeroMax: 102100, fifteenMax: 633600 },
    hoh: { zeroMax: 68350, fifteenMax: 598400 },
  },
}

/** Social Security (OASDI) contribution and benefit base. */
export const SS_WAGE_BASE: Record<string, number> = {
  '2027': 192300,
  '2026': 184500,
  '2025': 176100,
  '2024': 168600,
}

export function toTaxYear(y: string | undefined, fallback: TaxYear = LATEST_TAX_YEAR): TaxYear {
  return y === '2026' || y === '2027' ? y : fallback
}

export function toFiling(f: string | undefined): FilingStatus {
  return f === 'married' || f === 'hoh' ? f : 'single'
}

/** Progressive tax on `taxable` using bracket rows of [lower bound, rate]. */
export function bracketTax(taxable: number, brackets: Brackets): number {
  let tax = 0
  for (let i = 0; i < brackets.length; i++) {
    const [low, rate] = brackets[i]
    const high = i + 1 < brackets.length ? brackets[i + 1][0] : Infinity
    if (taxable > low) tax += (Math.min(taxable, high) - low) * rate
    else break
  }
  return tax
}
