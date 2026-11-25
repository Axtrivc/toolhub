'use client'

import type { ReactNode } from 'react'
import type { Locale } from '@/lib/i18n'
import { useApp } from '@/components/providers/AppProviders'

// ──────────────────────────── en ────────────────────────────
const en: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Metric vs. Imperial Weight Units</h2>
    <p>
      Weight (or more precisely, mass) is measured in two main systems worldwide. The{' '}
      <strong>metric system</strong> (milligrams, grams, kilograms, metric tons) is used in nearly
      every country and is based on powers of 10. The <strong>imperial system</strong> (ounces,
      pounds, stones) is used primarily in the United States and, for body weight, in the UK and
      Ireland.
    </p>

    <h2>Key Conversion Factors</h2>
    <ul>
      <li><strong>1 kilogram</strong> = 2.20462 pounds</li>
      <li><strong>1 pound</strong> = 0.453592 kilograms = 16 ounces</li>
      <li><strong>1 ounce</strong> = 28.3495 grams</li>
      <li><strong>1 stone</strong> = 14 pounds = 6.35029 kilograms</li>
      <li><strong>1 metric ton</strong> = 1000 kilograms = 2204.62 pounds</li>
    </ul>

    <h2>Common Uses</h2>
    <ul>
      <li><strong>Body weight:</strong> kg in most countries, lb or st in the US/UK</li>
      <li><strong>Cooking:</strong> grams in recipes worldwide, ounces/pounds in US recipes</li>
      <li><strong>Shipping and freight:</strong> kg globally, lb domestically in the US</li>
      <li><strong>Precious metals:</strong> troy ounces (different from regular ounces)</li>
      <li><strong>Babies:</strong> grams at birth in metric countries, pounds/ounces in the US</li>
    </ul>

    <h2>Quick Mental Conversions</h2>
    <ul>
      <li><strong>kg to lb:</strong> multiply by 2.2 (or double and add 10%)</li>
      <li><strong>lb to kg:</strong> divide by 2.2 (or halve and subtract 10%)</li>
      <li><strong>oz to g:</strong> multiply by 28</li>
      <li>80 kg ≈ 176 lb, 150 lb ≈ 68 kg</li>
    </ul>

    <h2>The Difference Between Mass and Weight</h2>
    <p>
      Technically, <strong>mass</strong> (kilograms) measures how much matter something contains,
      while <strong>weight</strong> (newtons, or pounds-force) measures the gravitational force on
      that mass. Your mass is the same on Earth and the Moon; your weight is about 1/6 on the Moon.
      In everyday use, we treat them as interchangeable, and this converter does the same.
    </p>
    <h2>Weigh a parcel in mixed units</h2>
    <p>{"For a parcel marked 3 lb 8 oz, divide 8 by 16 and enter 3.5 lb. The mass is 1.587573295 kg before display rounding. Entering 3.8 lb would count the fractional part as eight tenths of a pound. For postage, apply the carrier’s rounding rule after converting the full measured mass."}</p>
  </section>
)


// ──────────────────────────── Español ────────────────────────────
const es: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Unidades de peso métricas frente a imperiales</h2>
    <p>
      El peso (o más precisamente, la masa) se mide en dos sistemas principales en todo el mundo. El{' '}
      <strong>sistema métrico</strong> (miligramos, gramos, kilogramos, toneladas métricas) se usa
      en casi todos los países y se basa en potencias de 10. El <strong>sistema imperial</strong>{' '}
      (onzas, libras, stones) se usa principalmente en Estados Unidos y, para el peso corporal, en
      el Reino Unido e Irlanda.
    </p>

    <h2>Factores de conversión clave</h2>
    <ul>
      <li><strong>1 kilogramo</strong> = 2,20462 libras</li>
      <li><strong>1 libra</strong> = 0,453592 kilogramos = 16 onzas</li>
      <li><strong>1 onza</strong> = 28,3495 gramos</li>
      <li><strong>1 stone</strong> = 14 libras = 6,35029 kilogramos</li>
      <li><strong>1 tonelada métrica</strong> = 1000 kilogramos = 2204,62 libras</li>
    </ul>

    <h2>Usos comunes</h2>
    <ul>
      <li><strong>Peso corporal:</strong> kg en la mayoría de los países, lb o st en EE. UU./Reino Unido</li>
      <li><strong>Cocina:</strong> gramos en recetas de todo el mundo, onzas/libras en recetas de EE. UU.</li>
      <li><strong>Envío y flete:</strong> kg a nivel mundial, lb a nivel nacional en EE. UU.</li>
      <li><strong>Metales preciosos:</strong> onzas troy (diferentes de las onzas normales)</li>
      <li><strong>Bebés:</strong> gramos al nacer en países métricos, libras/onzas en EE. UU.</li>
    </ul>

    <h2>Conversiones mentales rápidas</h2>
    <ul>
      <li><strong>de kg a lb:</strong> multiplicar por 2,2 (o duplicar y sumar 10 %)</li>
      <li><strong>de lb a kg:</strong> dividir por 2,2 (o reducir a la mitad y restar 10 %)</li>
      <li><strong>de oz a g:</strong> multiplicar por 28</li>
      <li>80 kg ≈ 176 lb, 150 lb ≈ 68 kg</li>
    </ul>

    <h2>La diferencia entre masa y peso</h2>
    <p>
      Técnicamente, la <strong>masa</strong> (kilogramos) mide cuánta materia contiene algo, mientras
      que el <strong>peso</strong> (newtons, o libras-fuerza) mide la fuerza gravitatoria sobre esa
      masa. Tu masa es la misma en la Tierra y en la Luna; tu peso es aproximadamente 1/6 en la Luna.
      En el uso cotidiano los tratamos como intercambiables, y este conversor hace lo mismo.
    </p>
  </section>
)

// ──────────────────────────── Deutsch ────────────────────────────
const de: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Metrische vs. imperiale Gewichtseinheiten</h2>
    <p>
      Gewicht (oder genauer gesagt, Masse) wird weltweit in zwei Hauptsystemen gemessen. Das{' '}
      <strong>metrische System</strong> (Milligramm, Gramm, Kilogramm, metrische Tonnen) wird in
      fast jedem Land verwendet und basiert auf Zehnerpotenzen. Das{' '}
      <strong>imperiale System</strong> (Unzen, Pfund, Stone) wird hauptsächlich in den USA und, für
      Körpergewicht, im Vereinigten Königreich und in Irland verwendet.
    </p>

    <h2>Wichtige Umrechnungsfaktoren</h2>
    <ul>
      <li><strong>1 Kilogramm</strong> = 2,20462 Pfund</li>
      <li><strong>1 Pfund</strong> = 0,453592 Kilogramm = 16 Unzen</li>
      <li><strong>1 Unze</strong> = 28,3495 Gramm</li>
      <li><strong>1 Stone</strong> = 14 Pfund = 6,35029 Kilogramm</li>
      <li><strong>1 metrische Tonne</strong> = 1000 Kilogramm = 2204,62 Pfund</li>
    </ul>

    <h2>Häufige Anwendungen</h2>
    <ul>
      <li><strong>Körpergewicht:</strong> kg in den meisten Ländern, lb oder st in den USA/dem Vereinigten Königreich</li>
      <li><strong>Kochen:</strong> Gramm in Rezepten weltweit, Unzen/Pfund in US-Rezepten</li>
      <li><strong>Versand und Fracht:</strong> kg weltweit, lb national in den USA</li>
      <li><strong>Edelmetalle:</strong> Troy-Unzen (anders als normale Unzen)</li>
      <li><strong>Babys:</strong> Gramm bei der Geburt in metrischen Ländern, Pfund/Unzen in den USA</li>
    </ul>

    <h2>Schnelle Umrechnungen im Kopf</h2>
    <ul>
      <li><strong>kg zu lb:</strong> mit 2,2 multiplizieren (oder verdoppeln und 10 % addieren)</li>
      <li><strong>lb zu kg:</strong> durch 2,2 teilen (oder halbieren und 10 % abziehen)</li>
      <li><strong>oz zu g:</strong> mit 28 multiplizieren</li>
      <li>80 kg ≈ 176 lb, 150 lb ≈ 68 kg</li>
    </ul>

    <h2>Der Unterschied zwischen Masse und Gewicht</h2>
    <p>
      Streng genommen misst die <strong>Masse</strong> (Kilogramm), wie viel Materie etwas enthält,
      während das <strong>Gewicht</strong> (Newton oder Pound-force) die Gravitationskraft auf diese
      Masse misst. Deine Masse ist auf der Erde und auf dem Mond gleich; dein Gewicht beträgt auf
      dem Mond etwa 1/6. Im Alltag behandeln wir sie als austauschbar, und dieser Konverter tut dasselbe.
    </p>
  </section>
)

const CONTENT_BY_LOCALE: Record<Locale, ReactNode> = { en, es, de }

export function WeightConverterContent(): ReactNode {
  const { locale } = useApp()
  return CONTENT_BY_LOCALE[locale] ?? en
}
