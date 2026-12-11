'use client'

import type { ReactNode } from 'react'
import type { Locale } from '@/lib/i18n'
import { useApp } from '@/components/providers/AppProviders'

/**
 * TakeHomePayCalculator 长文正文 —— 三语 dispatcher
 *
 * en 分支与改造前渲染输出一致。es/de 仅客户端 hydration 后切换。
 */

// ──────────────────────────── en ────────────────────────────
const en: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>What comes out of a US paycheck</h2>
    <p>Four layers: federal income tax (withholding), FICA (6.2% Social Security up to the annual wage base plus 1.45% Medicare on everything), pre-tax deductions like 401(k) and medical premiums, then state tax where applicable.</p>
    <h2>Why 401(k) contributions hurt less than they look</h2>
    <p>Traditional 401(k) dollars come out before income tax, so a 6% contribution does not shrink your check by 6% — typically by about 4.5-5%. This calculator models that interaction directly.</p>
    <h2>Standard deduction assumption</h2>
    <p>The estimate applies the IRS standard deduction for the tax year you pick: $16,600 single / $33,200 married for 2027 (the default, matching 2027 paychecks), or $16,100 / $32,200 for 2026. The Social Security wage base is $192,300 in 2027 and $184,500 in 2026. Itemizers with large mortgages or charity may see lower actual withholding.</p>
    <h2>What is not included</h2>
    <p>State and local income tax, Roth contributions (after-tax), HSA, garnishments, and tax credits. Treat results as a close first-order estimate, not payroll-grade output.</p>
  </section>
)


// ──────────────────────────── Español ────────────────────────────
const es: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Qué sale de una nómina estadounidense</h2>
    <p>Cuatro capas: impuesto federal sobre la renta (retención), FICA (6,2 % de Seguro Social hasta la base salarial anual más 1,45 % de Medicare sobre todo), deducciones pre-impuestos como el 401(k) y las primas médicas, y luego el impuesto estatal donde aplique.</p>
    <h2>Por qué el 401(k) duele menos de lo que parece</h2>
    <p>Los dólares del 401(k) tradicional salen antes del impuesto sobre la renta, así que aportar el 6 % no reduce tu paga un 6 % — típicamente un 4,5-5 %. Esta calculadora modela esa interacción directamente.</p>
    <h2>Supuesto de deducción estándar</h2>
    <p>La estimación aplica la deducción estándar del IRS del año fiscal que elijas: 16 600 $ individual / 33 200 $ matrimonio conjunto en 2027 (por defecto, para las nóminas de 2027) o 16 100 $ / 32 200 $ en 2026. La base salarial del Seguro Social es de 192 300 $ en 2027 y 184 500 $ en 2026. Quien detalla deducciones por hipoteca grande o donaciones puede ver una retención real menor.</p>
    <h2>Qué no está incluido</h2>
    <p>Impuesto estatal y local, aportaciones Roth (después de impuestos), HSA, embargos y créditos fiscales. Toma el resultado como una estimación de primer orden razonable, no como una nómina exacta.</p>
  </section>
)

// ──────────────────────────── Deutsch ────────────────────────────
const de: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Was von einem US-Lohnzettel abgeht</h2>
    <p>Vier Schichten: Bundeseinkommensteuer (Einbehalt), FICA (6,2 % Social Security bis zur jährlichen Bemessungsgrenze plus 1,45 % Medicare auf alles), Vorabzüge wie 401(k) und Krankenversicherungsprämien, dann gegebenenfalls die Steuer des Bundesstaats.</p>
    <h2>Warum 401(k)-Beiträge weniger wehtun, als sie aussehen</h2>
    <p>Traditionelle 401(k)-Dollar gehen vor der Einkommensteuer ab, deshalb schrumpft dein Netto bei 6 % Beitrag nicht um 6 % — typischerweise um etwa 4,5-5 %. Dieser Rechner bildet diese Wechselwirkung direkt ab.</p>
    <h2>Standardabzug-Annahme</h2>
    <p>Die Schätzung setzt den IRS-Standardabzug des gewählten Steuerjahres an: 16 600 $ Single / 33 200 $ Zusammenveranlagung für 2027 (Standard, passend zu den Lohnabrechnungen 2027) oder 16 100 $ / 32 200 $ für 2026. Die Social-Security-Bemessungsgrenze liegt 2027 bei 192 300 $ und 2026 bei 184 500 $. Wer mit hoher Hypothek oder Spenden einzeln absetzt, sieht im echten Einbehalt oft weniger.</p>
    <h2>Was nicht enthalten ist</h2>
    <p>Staats- und Kommunalsteuer, Roth-Beiträge (nach Steuern), HSA, Pfändungen und Steuergutschriften. Behandle das Ergebnis als solide Näherung erster Ordnung, nicht als exakte Gehaltsabrechnung.</p>
  </section>
)

const CONTENT_BY_LOCALE: Record<Locale, ReactNode> = { en, es, de }

export function TakeHomePayCalculatorContent(): ReactNode {
  const { locale } = useApp()
  return CONTENT_BY_LOCALE[locale] ?? en
}
