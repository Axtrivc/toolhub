'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Locale } from '@/lib/i18n'
import { useApp } from '@/components/providers/AppProviders'

/**
 * Credit Card Minimum Payment Calculator 长文正文 —— 三语 dispatcher
 *
 * en 分支等价于原 ToolContent 渲染输出。es/de 仅客户端 hydration 后切换。
 */

const formulaStyle = { fontFamily: 'monospace', background: 'rgb(var(--bg-subtle))', padding: '0.75rem 1rem', borderRadius: '0.5rem', fontSize: '0.95rem' } as const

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
    <h2>¿Qué es esta herramienta?</h2>
    <p>
      El <strong>pago mínimo</strong> es la cantidad más pequeña que el emisor de tu tarjeta
      aceptará cada mes sin cobrarte una comisión por demora ni reportarte como moroso. Se
      calcula como un pequeño porcentaje de tu saldo (normalmente del 1 % al 3 %) más los
      intereses y comisiones devengados ese mes. Esta calculadora muestra exactamente a dónde
      va tu pago mínimo — cuánto son intereses, cuánto reduce realmente tu deuda y cuánto
      tiempo estarías pagando si solo enviaras siempre el mínimo.
    </p>
    <p>
      Las matemáticas son brutales. Con un saldo típico, el pago mínimo se fija deliberadamente
      lo bastante bajo para que la mayor parte cubra intereses, dejando solo una mínima porción
      para el capital. Es por diseño: un pago mínimo bajo te mantiene pagando el máximo tiempo
      posible. Entender el desglose es el primer paso para escapar de ello.
    </p>

    <div>
      <h2>Cómo se calcula el pago mínimo</h2>
      <p>Cada emisor usa una fórmula ligeramente distinta, pero el patrón común es:</p>
      <ul>
        <li><strong>Del 1 % al 3 % del saldo de tu estado de cuenta</strong>, más</li>
        <li><strong>Los cargos por intereses de ese mes</strong>, más</li>
        <li><strong>Cualquier comisión por demora o por exceso del límite</strong> del ciclo anterior.</li>
      </ul>
      <p>
        Suele haber también un suelo — una cantidad mínima (a menudo 25–35 $) que se aplica
        cuando el cálculo porcentual sale más bajo. Algunos emisores usan en su lugar una fórmula
        como «intereses + comisiones + 1 % del capital», que amortiza algo más rápido. El método
        exacto figura en tu acuerdo del titular de la tarjeta.
      </p>
    </div>

    <div>
      <h2>La fórmula</h2>
      <p>Esta calculadora usa el modelo más común — un porcentaje del saldo con un suelo:</p>
      <p style={formulaStyle}>Pago&nbsp;mínimo = max(Suelo, Saldo × Mín%)</p>
      <p style={formulaStyle}>Interés&nbsp;mensual = Saldo × (APR ÷ 12)</p>
      <p style={formulaStyle}>A&nbsp;capital = Pago&nbsp;mínimo − Interés&nbsp;mensual</p>
      <p>
        donde <strong>Suelo</strong> suele ser de 25–35 $, <strong>Mín%</strong> normalmente del
        1 % al 3 %, y <strong>APR ÷ 12</strong> convierte la tasa anual en mensual. Esta es la
        fórmula que la calculadora anterior aplica a tus cifras en tiempo real.
      </p>
    </div>

    <div>
      <h2>Ejemplo: saldo de 5 000 $ al 19,99 % de APR</h2>
      <p>Esta es la parte que sorprende a la gente. Aquí tienes un ejemplo resuelto con los valores predeterminados de esta calculadora — un <strong>saldo de 5 000 $ al 19,99 % de APR</strong> con un pago mínimo del 2 %:</p>
      <ul>
        <li><strong>Interés mensual:</strong> 83,29 $ (= 5 000 $ × 0,1999 ÷ 12)</li>
        <li><strong>Pago mínimo (2 %, suelo de 25 $):</strong> 100,00 $ (= 5 000 $ × 2 %)</li>
        <li><strong>A capital:</strong> solo 16,71 $ (= 100,00 $ − 83,29 $)</li>
      </ul>
      <p>
        En otras palabras, alrededor del <strong>83 % de tu pago se evapora en intereses</strong>,
        y solo el 17 % reduce lo que debes. A ese ritmo se tardan <strong>décadas</strong> en
        pagar — y eso asumiendo que no cargues ni un dólar más. Si tu pago es igual o inferior al
        interés mensual, el saldo no baja en absoluto. Puedes verificar todas las cifras
        anteriores introduciendo 5000 / 19.99 / 2 en la calculadora.
      </p>
    </div>

    <div>
      <h2>Por qué los bancos fijan mínimos tan bajos</h2>
      <p>
        Los pagos mínimos solían rondar el 5 % del saldo. En los años 2000, los reguladores
        presionaron a los emisores para que subieran el mínimo y los consumidores pudieran
        realmente saldar la deuda, y muchos pasaron al modelo actual de ~1 %–3 % más intereses.
        Esa fórmula sigue extendiendo el reembolso a lo largo de muchos años — pero garantiza que
        el préstamo sea técnicamente reembolsable, lo cual cumple las normas. Desde la
        perspectiva del banco, un calendario más largo significa más ingresos por intereses;
        desde la tuya, miles de dólares en intereses evitables. El sistema es legal, pero la
        única protección que de verdad te ayuda es pagar más del mínimo.
      </p>
    </div>

    <div>
      <h2>Cómo leer tu estado de cuenta</h2>
      <ul>
        <li>
          <strong>Casilla de aviso del pago mínimo:</strong> obligatoria en los estados de cuenta
          estadounidenses desde 2010. Muestra cuánto tarda el reembolso al mínimo frente a la
          cantidad para saldar en 3 años. Léela — es la imagen más clara de tu situación.
        </li>
        <li>
          <strong>Aviso de pago atrasado:</strong> la comisión (hasta ~41 $) y la APR penal (a
          menudo 29,99 %) que se aplican si te pasas de la fecha de vencimiento.
        </li>
        <li>
          <strong>Cargo por intereses:</strong> el interés total devengado este mes. Compáralo
          con tu pago mínimo — si el interés es la mayor parte del pago, no estás avanzando.
        </li>
      </ul>
    </div>

    <div>
      <h2>La solución: paga por encima del mínimo</h2>
      <p>
        Cada dólar que pagas por encima de los intereses va 100 % al capital. El efecto se
        acumula: a medida que el capital se reduce, el interés del mes siguiente también, así
        que una parte aún mayor de tu pago va al capital. Este es el mecanismo que hace tan
        poderosos los pequeños pagos extra.
      </p>
      <ul>
        <li><strong>5 000 $ al 19,99 %, mínimo (~100 $):</strong> ~44 años, ~20 150 $ en intereses</li>
        <li><strong>Mismo saldo, 200 $/mes:</strong> ~2,8 años, ~1 520 $ en intereses</li>
        <li><strong>Mismo saldo, 500 $/mes:</strong> ~1 año, ~515 $ en intereses</li>
      </ul>
      <p>
        Consulta nuestra <em>Calculadora de pago de tarjeta de crédito</em> para la estrategia
        completa (avalancha, bola de nieve, transferencias de saldo) — esta página se centra en
        entender el pago mínimo en sí.
      </p>
    </div>
    <p><Link href="/blog/reading-the-36-month-payoff-box/">Cómo leer la estimación de pago a 36 meses</Link></p>
  </section>
)

// ──────────────────────────── Deutsch ────────────────────────────
const de: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Was ist dieses Werkzeug?</h2>
    <p>
      Die <strong>Mindestzahlung</strong> ist der kleinste Betrag, den dein Kartenaussteller jeden
      Monat akzeptiert, ohne eine Säumnisgebühr zu erheben oder dich als säumig zu melden. Sie
      wird als ein kleiner Prozentsatz deines Saldos (normalerweise 1 %–3 %) berechnet plus der in
      diesem Monat angefallenen Zinsen und Gebühren. Dieser Rechner zeigt genau, wohin deine
      Mindestzahlung geht — wie viel davon Zinsen sind, wie viel deine Schuld tatsächlich reduziert und wie
      lange du zahlen müsstest, wenn du immer nur das Minimum überweist.
    </p>
    <p>
      Die Mathematik ist brutal. Bei einem typischen Saldo wird die Mindestzahlung absichtlich so
      niedrig angesetzt, dass der Großteil davon Zinsen abdeckt und nur ein winziger Teil für
      die Tilgung bleibt. Das ist Absicht: Eine niedrige Mindestzahlung hält dich am längsten am
      Zahnen. Die Aufschlüsselung zu verstehen, ist der erste Schritt, um der Schuldenfalle zu entkommen.
    </p>

    <div>
      <h2>Wie die Mindestzahlung berechnet wird</h2>
      <p>Jeder Aussteller verwendet eine leicht andere Formel, aber das Muster ist:</p>
      <ul>
        <li><strong>1 %–3 % deines Rechnungssaldos</strong>, plus</li>
        <li><strong>Die Zinsbelastungen dieses Monats</strong>, plus</li>
        <li><strong>Etwaige Säumnis- oder Limitüberschreitungsgebühren</strong> aus dem vorherigen Zyklus.</li>
      </ul>
      <p>
        Es gibt meist auch einen Boden — einen Mindestbetrag (oft 25–35 $), der greift, wenn die
        Prozentrechnung niedriger ausfällt. Manche Aussteller verwenden stattdessen eine Formel wie
        „Zinsen + Gebühren + 1 % Tilgung“, die den Kredit etwas schneller tilgt. Die genaue Methode
        steht in deiner Kartenvereinbarung.
      </p>
    </div>

    <div>
      <h2>Die Formel</h2>
      <p>Dieser Rechner verwendet das gängigste Modell — ein Prozentsatz des Saldos mit einem Boden:</p>
      <p style={formulaStyle}>Mindestzahlung = max(Boden, Saldo × Min%)</p>
      <p style={formulaStyle}>Monatszins = Saldo × (APR ÷ 12)</p>
      <p style={formulaStyle}>Tilgung = Mindestzahlung − Monatszins</p>
      <p>
        wobei <strong>Boden</strong> typischerweise 25–35 $ ist, <strong>Min%</strong> normalerweise
        1 %–3 %, und <strong>APR ÷ 12</strong> den Jahressatz in einen Monatssatz umrechnet. Das ist
        die Formel, die der obige Rechner in Echtzeit auf deine Zahlen anwendet.
      </p>
    </div>

    <div>
      <h2>Beispiel: 5 000 $ Saldo bei 19,99 % APR</h2>
      <p>Das ist der Teil, der Leute überrascht. Hier ein durchgerechnetes Beispiel mit den Standardwerten dieses Rechners — ein <strong>5 000 $-Saldo bei 19,99 % APR</strong> mit 2 % Mindestzahlung:</p>
      <ul>
        <li><strong>Monatszins:</strong> 83,29 $ (= 5 000 $ × 0,1999 ÷ 12)</li>
        <li><strong>Mindestzahlung (2 %, Boden 25 $):</strong> 100,00 $ (= 5 000 $ × 2 %)</li>
        <li><strong>Tilgung:</strong> nur 16,71 $ (= 100,00 $ − 83,29 $)</li>
      </ul>
      <p>
        Mit anderen Worten: Etwa <strong>83 % deiner Zahlung verschwinden als Zinsen</strong>, nur
        17 % reduzieren deine Schuld. In diesem Tempo dauert es <strong>Jahrzehnte</strong> bis zur
        Tilgung — und das unter der Annahme, dass du keinen einzigen Dollar mehr belastest. Wenn
        deine Zahlung beim Monatszins oder darunter liegt, sinkt der Saldo gar nicht. Du kannst jede
        Zahl oben nachprüfen, indem du 5000 / 19.99 / 2 in den Rechner eingibst.
      </p>
    </div>

    <div>
      <h2>Warum Banken die Mindestzahlung so niedrig ansetzen</h2>
      <p>
        Früher lagen Mindestzahlungen bei etwa 5 % des Saldos. In den 2000ern drängten
        Aufsichtsbehörden die Aussteller, die Mindestzahlungen zu erhöhen, damit Verbraucher ihre
        Schulden tatsächlich tilgen konnten, und viele wechselten zum aktuellen Modell aus ~1 %–3 %
        plus Zinsen. Diese Formel streckt die Rückzahlung noch über viele Jahre — aber sie
        garantiert, dass der Kredit technisch rückzahlbar ist, was den Vorschriften genügt. Aus
        Sicht der Bank bedeutet ein längerer Rückzahlungsplan mehr Zinseinnahmen; aus deiner Sicht
        bedeutet es Tausende an vermeidbaren Zinsen. Das System ist legal, aber der einzige Schutz,
        der dir wirklich hilft, ist, mehr als das Minimum zu zahlen.
      </p>
    </div>

    <div>
      <h2>So liest du deine Abrechnung</h2>
      <ul>
        <li>
          <strong>Mindestzahlung-Warnkasten:</strong> seit 2010 auf US-Abrechnungen vorgeschrieben.
          Zeigt, wie lange die Tilgung beim Minimum dauert vs. den Betrag für 3-jährige Tilgung. Lies
          ihn — er ist das klarste Bild deiner Situation.
        </li>
        <li>
          <strong>Säumniswarnung:</strong> die Gebühr (bis ~41 $) und der Straf-APR (oft 29,99 %),
          die anfallen, wenn du das Fälligkeitsdatum verpasst.
        </li>
        <li>
          <strong>Zinsbelastung:</strong> die gesamten in diesem Monat angefallenen Zinsen.
          Vergleiche sie mit deiner Mindestzahlung — wenn der Zins den Großteil der Zahlung
          ausmacht, trittst du auf der Stelle.
        </li>
      </ul>
    </div>

    <div>
      <h2>Die Lösung: Zahle über dem Minimum</h2>
      <p>
        Jeder Dollar, den du über den Zinsen hinaus zahlst, geht zu 100 % in die Tilgung. Der
        Effekt verstärkt sich: Wenn der Saldo schrumpft, sinkt auch der Zins im nächsten Monat,
        sodass noch mehr deiner Zahlung in die Tilgung fließt. Das ist der Mechanismus, der kleine
        Sondertilgungen so wirkungsvoll macht.
      </p>
      <ul>
        <li><strong>5 000 $ bei 19,99 %, Minimum (~100 $):</strong> ~44 Jahre, ~20 150 $ Zinsen</li>
        <li><strong>Gleicher Saldo, 200 $/Monat:</strong> ~2,8 Jahre, ~1 520 $ Zinsen</li>
        <li><strong>Gleicher Saldo, 500 $/Monat:</strong> ~1 Jahr, ~515 $ Zinsen</li>
      </ul>
      <p>
        Siehe unseren verwandten <em>Kreditkarten-Abbezahlrechner</em> für die volle Strategie
        (Lawine, Schneeball, Balance-Transfers) — diese Seite konzentriert sich auf das
        Verständnis der Mindestzahlung selbst.
      </p>
    </div>
    <p><Link href="/blog/reading-the-36-month-payoff-box/">Die 36-Monats-Angabe auf der Kartenabrechnung</Link></p>
  </section>
)

const CONTENT_BY_LOCALE: Record<Locale, ReactNode> = { en, es, de }

export function CreditCardMinimumPaymentCalculatorContent(): ReactNode {
  const { locale } = useApp()
  return CONTENT_BY_LOCALE[locale] ?? en
}
