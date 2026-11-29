'use client'

import { LocaleLink as Link } from '@/components/LocaleLink'
import type { ReactNode } from 'react'
import type { Locale } from '@/lib/i18n'
import { useApp } from '@/components/providers/AppProviders'

/**
 * Credit Card Minimum Payment Calculator 长文正文 —— 三语 dispatcher
 *
 * en 分支等价于原 ToolContent 渲染输出。es/de 仅客户端 hydration 后切换。
 */

// ──────────────────────────── en(与改造前渲染输出一致) ────────────────────────────
const en: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>How issuers calculate the minimum due</h2>
    <p>Look for the minimum payment and due date on your statement. The formula depends on the card agreement. These two US examples use different floors.</p>
    <ul>
      <li><strong>Wells Fargo Choice Privileges Mastercard.</strong> The 2024 second-quarter agreement compares $25 with 1% of the new balance plus billed interest and specified fees. Past-due amounts, the small-balance rule and upward rounding can change the amount due. <a href="https://files.consumerfinance.gov/a/assets/credit-card-agreements/pdf/QCCA2Q2024/WELLS_FARGO_BANK_NATIONAL_ASSOCIATION/Choice_Privileges%C2%AE_Mastercard%C2%AE_Credit_Card_Account_Agreement-377698.pdf">Agreement, section 20 (2024)</a>.</li>
      <li><strong>Chase.</strong> Its public explanation describes most accounts as owing the greater of $40 or 1% of the statement balance plus interest and late fees. A balance below $40 is payable in full. Check your own terms. <a href="https://www.chase.com/personal/credit-cards/education/basics/how-to-calculate-your-minimum-credit-card-payment">Chase minimum-payment explanation (accessed 2026)</a>.</li>
    </ul>
    <h2>What the calculator measures</h2>
    <p>The model applies the selected percentage to the opening balance with a $25 floor. Interest accrues monthly at APR divided by 12. The final payment cannot exceed the balance plus that month’s interest. It assumes a constant rate, no new spending and no fees.</p>
    <p>Start with $5,000 at 19.99% and a 2% minimum. The first $100.00 payment covers $83.29 of interest and $16.71 of principal. As the balance falls, the payment shrinks until the floor takes over. The simulation takes 523 months and charges $20,151.45 in total interest. Figures shown are rounded to cents.</p>
    <p>For a purchase balance with an active grace period, paying the $5,000 statement in full by the due date can leave $0 purchase interest. This comparison assumes no residual interest. Cash advances and balances already accruing interest can still incur charges.</p>
    <p>The simulation stops at 600 months. An over-limit result means this model did not reach payoff within 50 years. Compare the first payment with monthly interest before interpreting that result.</p>
    <p><Link href="/blog/reading-the-36-month-payoff-box/">Reading the 36-Month Payoff Box</Link></p>
  </section>
)


// ──────────────────────────── Español ────────────────────────────
const es: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Cómo se determina el mínimo exigido</h2>
    <p>Consulta el importe y la fecha de vencimiento en tu estado de cuenta. La fórmula depende del emisor y del contrato.</p>
    <ul>
      <li>Wells Fargo Choice Privileges Mastercard compara $25 con el 1% del nuevo saldo más los intereses y determinados cargos. Los atrasos, los saldos pequeños y el redondeo al dólar superior pueden cambiar el importe. <a href="https://files.consumerfinance.gov/a/assets/credit-card-agreements/pdf/QCCA2Q2024/WELLS_FARGO_BANK_NATIONAL_ASSOCIATION/Choice_Privileges%C2%AE_Mastercard%C2%AE_Credit_Card_Account_Agreement-377698.pdf">Contrato de 2024, segundo trimestre, sección 20</a>.</li>
      <li>Para la mayoría de sus tarjetas, Chase compara $40 con el 1% del saldo más intereses y cargos por demora. Un saldo inferior a $40 se paga en su totalidad. <a href="https://www.chase.com/personal/credit-cards/education/basics/how-to-calculate-your-minimum-credit-card-payment">Explicación de Chase, consultada en 2026</a>.</li>
    </ul>
    <h2>Ejemplo del modelo</h2>
    <p>Introduce $5.000, una tasa anual del 19,99% y un mínimo del 2%. De la primera cuota de $100,00, $83,29 cubren intereses y $16,71 reducen el principal. El modelo usa la tasa anual dividida por doce, sin compras nuevas ni comisiones. Con el mínimo de $25, el saldo se liquida en 523 meses con $20.151,45 de intereses.</p>
    <p>Si existe un periodo de gracia y todas las compras cumplen los requisitos, pagar el saldo completo a tiempo puede dejar los intereses de compra en $0. Un saldo que ya devenga intereses puede generar intereses residuales. La simulación se detiene a los 600 meses. Si todavía queda saldo, la pantalla indica que se ha superado ese límite.</p>
    <p><Link href="/blog/reading-the-36-month-payoff-box/">Cómo leer la estimación de pago a 36 meses</Link></p>
  </section>
)

// ──────────────────────────── Deutsch ────────────────────────────
const de: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Wie der Mindestbetrag entsteht</h2>
    <p>Fälligkeit und geschuldeter Mindestbetrag stehen auf der Abrechnung. Die Berechnung unterscheidet sich je nach Vertrag.</p>
    <ul>
      <li>Beim Wells Fargo Choice Privileges Mastercard wird der höhere Betrag aus 25 Dollar und 1 % des neuen Saldos zuzüglich Zinsen und bestimmter Gebühren angesetzt. Rückstände, kleine Restbeträge und die Aufrundung auf volle Dollar beeinflussen die Zahlung. <a href="https://files.consumerfinance.gov/a/assets/credit-card-agreements/pdf/QCCA2Q2024/WELLS_FARGO_BANK_NATIONAL_ASSOCIATION/Choice_Privileges%C2%AE_Mastercard%C2%AE_Credit_Card_Account_Agreement-377698.pdf">Vertrag, zweites Quartal 2024, Abschnitt 20</a>.</li>
      <li>Für die meisten Chase-Karten gilt laut Anbieter der höhere Betrag aus 40 Dollar und 1 % des Abrechnungssaldos zuzüglich Zinsen und Verzugsgebühren. Unter 40 Dollar ist der volle Saldo fällig. <a href="https://www.chase.com/personal/credit-cards/education/basics/how-to-calculate-your-minimum-credit-card-payment">Erläuterung von Chase, abgerufen 2026</a>.</li>
    </ul>
    <h2>Rechenbeispiel</h2>
    <p>Bei 5.000 Dollar, 19,99 % Jahreszins und 2 % Mindestzahlung decken von den ersten 100,00 Dollar genau 83,29 Dollar Zinsen und 16,71 Dollar Tilgung. Das Modell rechnet mit dem Jahreszins geteilt durch zwölf, ohne neue Käufe oder Gebühren. Mit der Untergrenze von 25 Dollar dauert die Rückzahlung 523 Monate und kostet 20.151,45 Dollar Zinsen.</p>
    <p>Bei gültiger zinsfreier Zahlungsfrist kann eine vollständige fristgerechte Zahlung für begünstigte Käufe zu 0 Dollar Kaufzinsen führen. Bei schon verzinsten Salden können Restzinsen anfallen. Die Simulation endet nach 600 Monaten. Bleibt eine Restschuld, meldet der Rechner die überschrittene Laufzeit.</p>
    <p><Link href="/blog/reading-the-36-month-payoff-box/">Die 36-Monats-Angabe auf der Kartenabrechnung</Link></p>
  </section>
)

const CONTENT_BY_LOCALE: Record<Locale, ReactNode> = { en, es, de }

export function CreditCardMinimumPaymentCalculatorContent(): ReactNode {
  const { locale } = useApp()
  return CONTENT_BY_LOCALE[locale] ?? en
}
