'use client'

import type { ReactNode } from 'react'
import type { Locale } from '@/lib/i18n'
import { useApp } from '@/components/providers/AppProviders'

/**
 * GPA Calculator 长文正文 —— 三语 dispatcher
 *
 * en 分支等价于原渲染输出。es/de 仅客户端 hydration 后切换。
 */

// ──────────────────────────── en (与改造前渲染输出一致) ────────────────────────────
const en: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>What Is GPA?</h2>
    <p>
      <strong>GPA</strong> (Grade Point Average) is a number that summarizes your academic
      performance across all your courses, typically on a scale from 0.0 to 4.0. Each letter grade
      is assigned a point value, and your GPA is the credit-weighted average of those points. It&apos;s
      the standard metric colleges, scholarship committees, and employers use to compare students.
    </p>

    <h2>The Standard 4.0 GPA Scale</h2>
    <ul>
      <li><strong>A / A+:</strong> 4.0 (Excellent)</li>
      <li><strong>A-:</strong> 3.7</li>
      <li><strong>B+:</strong> 3.3</li>
      <li><strong>B:</strong> 3.0 (Good)</li>
      <li><strong>B-:</strong> 2.7</li>
      <li><strong>C+:</strong> 2.3</li>
      <li><strong>C:</strong> 2.0 (Satisfactory)</li>
      <li><strong>D:</strong> 1.0 (Passing)</li>
      <li><strong>F:</strong> 0.0 (Failing)</li>
    </ul>

    <h2>How GPA Is Calculated</h2>
    <p>
      GPA is a <strong>credit-weighted average</strong>, not a simple average of your grades. A
      4-credit course counts twice as much as a 2-credit course. The formula:
    </p>
    <p>
      <code>GPA = Σ(grade points × credits) ÷ Σ(credits)</code>
    </p>
    <p>
      For example, if you have an A (4.0) in a 3-credit course and a B (3.0) in a 4-credit course:
      <code> (4.0×3 + 3.0×4) ÷ (3+4) = 24 ÷ 7 = 3.43</code>.
    </p>

    <h2>Why GPA Matters</h2>
    <ul>
      <li><strong>College admissions.</strong> Most universities weight GPA heavily in their decisions.</li>
      <li><strong>Scholarships.</strong> Many require a minimum GPA (often 3.0, 3.5, or 3.7).</li>
      <li><strong>Honors programs.</strong> Dean&apos;s List typically requires 3.5+; Latin honors (cum laude) often start at 3.5.</li>
      <li><strong>Graduate school.</strong> Competitive programs often expect 3.5+.</li>
      <li><strong>First jobs.</strong> Some employers filter by GPA, especially for new graduates.</li>
    </ul>

    <h2>Weighted vs. Unweighted GPA</h2>
    <p>
      This calculator uses the <strong>unweighted</strong> 4.0 scale, where an A is always 4.0
      regardless of course difficulty. Many high schools use a <strong>weighted</strong> scale that
      gives extra points for honors or AP classes (an A in AP might be 5.0). If your school weights
      grades, adjust the grade point values to match — the math is the same.
    </p>

    <h2>How to Raise Your GPA</h2>
    <ol>
      <li><strong>Focus on high-credit courses.</strong> They move your GPA the most.</li>
      <li><strong>Retake failed classes</strong> if your school replaces the grade.</li>
      <li><strong>Take easier electives strategically</strong> to offset tougher required courses.</li>
      <li><strong>Use office hours.</strong> A small grade bump (B+ to A-) compounds across classes.</li>
    </ol>
    <h2>Rebuild the sample transcript</h2>
    <p>On this 4.0 scale, 36.7 grade points divided by 10 credits gives 3.67. History carries more weight because it has an extra credit. For an official transcript, use the institution’s conversion scale and repeat-course policy.</p>
    <div className="overflow-x-auto">
      <table>
        <thead><tr><th>Course</th><th>Credits</th><th>Grade</th><th>Weighted points</th></tr></thead>
        <tbody>
            <tr><td>Mathematics</td><td>3</td><td>A · 4.0</td><td>12.0</td></tr>
            <tr><td>English</td><td>3</td><td>B+ · 3.3</td><td>9.9</td></tr>
            <tr><td>History</td><td>4</td><td>A− · 3.7</td><td>14.8</td></tr>
        </tbody>
      </table>
    </div>
  </section>
)


// ──────────────────────────── Español ────────────────────────────
const es: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>¿Qué es el GPA?</h2>
    <p>
      El <strong>GPA</strong> (Grade Point Average, promedio de calificaciones) es un número que resume tu desempeño
      académico en todos tus cursos, normalmente en una escala de 0,0 a 4,0. Cada letra de calificación tiene
      asignado un valor en puntos, y tu GPA es el promedio ponderado por créditos de esos puntos. Es la métrica
      estándar que usan universidades, comités de becas y empleadores para comparar estudiantes.
    </p>

    <h2>La escala estándar de GPA 4.0</h2>
    <ul>
      <li><strong>A / A+:</strong> 4,0 (Excelente)</li>
      <li><strong>A-:</strong> 3,7</li>
      <li><strong>B+:</strong> 3,3</li>
      <li><strong>B:</strong> 3,0 (Bueno)</li>
      <li><strong>B-:</strong> 2,7</li>
      <li><strong>C+:</strong> 2,3</li>
      <li><strong>C:</strong> 2,0 (Satisfactorio)</li>
      <li><strong>D:</strong> 1,0 (Aprobado)</li>
      <li><strong>F:</strong> 0,0 (Reprobado)</li>
    </ul>

    <h2>Cómo se calcula el GPA</h2>
    <p>
      El GPA es un <strong>promedio ponderado por créditos</strong>, no un promedio simple de tus calificaciones. Un
      curso de 4 créditos cuenta el doble que uno de 2. La fórmula:
    </p>
    <p>
      <code>GPA = Σ(puntos × créditos) ÷ Σ(créditos)</code>
    </p>
    <p>
      Por ejemplo, si tienes una A (4,0) en un curso de 3 créditos y una B (3,0) en uno de 4 créditos:
      <code> (4,0×3 + 3,0×4) ÷ (3+4) = 24 ÷ 7 = 3,43</code>.
    </p>

    <h2>Por qué importa el GPA</h2>
    <ul>
      <li><strong>Admisión universitaria.</strong> La mayoría de las universidades ponderan mucho el GPA en sus decisiones.</li>
      <li><strong>Becas.</strong> Muchas exigen un GPA mínimo (a menudo 3,0, 3,5 o 3,7).</li>
      <li><strong>Programas de honores.</strong> El Dean&apos;s List suele requerir 3,5+; los honores latinos (cum laude) suelen empezar en 3,5.</li>
      <li><strong>Posgrado.</strong> Los programas competitivos suelen esperar 3,5+.</li>
      <li><strong>Primer empleo.</strong> Algunos empleadores filtran por GPA, sobre todo con recién graduados.</li>
    </ul>

    <h2>GPA ponderado vs. no ponderado</h2>
    <p>
      Esta calculadora usa la escala <strong>no ponderada</strong> de 4,0, donde una A siempre vale 4,0
      independientemente de la dificultad del curso. Muchas escuelas secundarias usan una escala <strong>ponderada</strong>{' '}
      que da puntos extra por cursos de honores o AP (una A en AP puede ser 5,0). Si tu escuela pondera las
      calificaciones, ajusta los valores de puntos para que coincidan — la matemática es la misma.
    </p>

    <h2>Cómo subir tu GPA</h2>
    <ol>
      <li><strong>Concéntrate en los cursos de muchos créditos.</strong> Mueven tu GPA más que ningún otro.</li>
      <li><strong>Vuelve a cursar las asignaturas reprobadas</strong> si tu escuela reemplaza la nota.</li>
      <li><strong>Elige optativas más ligeras con estrategia</strong> para compensar los cursos obligatorios más duros.</li>
      <li><strong>Aprovecha las tutorías.</strong> Una pequeña mejora (de B+ a A-) se acumula entre asignaturas.</li>
    </ol>
    <h2>Reproduce el expediente de ejemplo</h2>
    <p>En esta escala de 4,0, los 36,7 puntos divididos entre 10 créditos dan 3,67. Historia pesa más por su crédito adicional. Para un expediente oficial consulta la escala del centro y su regla para asignaturas repetidas.</p>
    <div className="overflow-x-auto">
      <table>
        <thead><tr><th>Asignatura</th><th>Créditos</th><th>Nota</th><th>Puntos ponderados</th></tr></thead>
        <tbody>
            <tr><td>Matemáticas</td><td>3</td><td>A · 4.0</td><td>12.0</td></tr>
            <tr><td>Inglés</td><td>3</td><td>B+ · 3.3</td><td>9.9</td></tr>
            <tr><td>Historia</td><td>4</td><td>A− · 3.7</td><td>14.8</td></tr>
        </tbody>
      </table>
    </div>
  </section>
)

// ──────────────────────────── Deutsch ────────────────────────────
const de: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Was ist der GPA?</h2>
    <p>
      Der <strong>GPA</strong> (Grade Point Average, Notendurchschnitt) ist eine Zahl, die deine akademische Leistung
      über alle Kurse hinweg zusammenfasst, üblicherweise auf einer Skala von 0,0 bis 4,0. Jeder Buchstabennote ist ein
      Punktwert zugeordnet, und dein GPA ist der nach Credits gewichtete Durchschnitt dieser Punkte. Er ist die
      Standardkennzahl, mit der Universitäten, Stipendienausschüsse und Arbeitgeber Studierende vergleichen.
    </p>

    <h2>Die Standard-GPA-Skala 4,0</h2>
    <ul>
      <li><strong>A / A+:</strong> 4,0 (Auszeichnung)</li>
      <li><strong>A-:</strong> 3,7</li>
      <li><strong>B+:</strong> 3,3</li>
      <li><strong>B:</strong> 3,0 (Gut)</li>
      <li><strong>B-:</strong> 2,7</li>
      <li><strong>C+:</strong> 2,3</li>
      <li><strong>C:</strong> 2,0 (Befriedigend)</li>
      <li><strong>D:</strong> 1,0 (Bestanden)</li>
      <li><strong>F:</strong> 0,0 (Nicht bestanden)</li>
    </ul>

    <h2>Wie der GPA berechnet wird</h2>
    <p>
      Der GPA ist ein <strong>nach Credits gewichteter Durchschnitt</strong>, kein einfacher Notendurchschnitt. Ein
      4-Credit-Kurs zählt doppelt so viel wie ein 2-Credit-Kurs. Die Formel:
    </p>
    <p>
      <code>GPA = Σ(Punkte × Credits) ÷ Σ(Credits)</code>
    </p>
    <p>
      Beispiel: Du hast eine A (4,0) in einem 3-Credit-Kurs und eine B (3,0) in einem 4-Credit-Kurs:
      <code> (4,0×3 + 3,0×4) ÷ (3+4) = 24 ÷ 7 = 3,43</code>.
    </p>

    <h2>Warum der GPA wichtig ist</h2>
    <ul>
      <li><strong>Uni-Zulassung.</strong> Die meisten Universitäten gewichten den GPA stark in ihren Entscheidungen.</li>
      <li><strong>Stipendien.</strong> Viele fordern einen Mindest-GPA (oft 3,0, 3,5 oder 3,7).</li>
      <li><strong>Honors-Programme.</strong> Die Dean&apos;s List erfordert meist 3,5+; lateinische Ehrungen (cum laude) beginnen oft bei 3,5.</li>
      <li><strong>Postgraduiertenstudium.</strong> Wettbewerbsfähige Programme erwarten oft 3,5+.</li>
      <li><strong>Erster Job.</strong> Manche Arbeitgeber filtern nach GPA, besonders bei Absolventen.</li>
    </ul>

    <h2>Gewichteter vs. ungewichteter GPA</h2>
    <p>
      Dieser Rechner verwendet die <strong>ungewichtete</strong> 4,0-Skala, bei der ein A immer 4,0 ergibt,
      unabhängig von der Schwierigkeit des Kurses. Viele Oberstufen nutzen eine <strong>gewichtete</strong> Skala, die
      für Honors- oder AP-Kurse Extrapunkte vergibt (ein A in AP kann 5,0 sein). Wenn deine Schule Noten gewichtet,
      passe die Punktwerte entsprechend an — die Mathematik bleibt dieselbe.
    </p>

    <h2>Wie du deinen GPA verbesserst</h2>
    <ol>
      <li><strong>Konzentriere dich auf Kurse mit vielen Credits.</strong> Sie bewegen deinen GPA am meisten.</li>
      <li><strong>Wiederhole nicht bestandene Kurse</strong>, wenn deine Schule die Note ersetzt.</li>
      <li><strong>Wähle strategisch leichtere Wahlfächer</strong>, um schwerere Pflichtkurse auszugleichen.</li>
      <li><strong>Nutze die Sprechstunden.</strong> Eine kleine Verbesserung (B+ auf A-) summiert sich über Kurse hinweg.</li>
    </ol>
    <h2>Die Beispielnoten nachrechnen</h2>
    <p>Auf dieser 4,0-Skala ergeben 36,7 gewichtete Punkte geteilt durch 10 Credits einen GPA von 3,67. Geschichte zählt wegen des zusätzlichen Credits stärker. Für das offizielle Zeugnis gelten die Skala und die Wiederholungsregeln der Hochschule.</p>
    <div className="overflow-x-auto">
      <table>
        <thead><tr><th>Fach</th><th>Credits</th><th>Note</th><th>Gewichtete Punkte</th></tr></thead>
        <tbody>
            <tr><td>Mathematik</td><td>3</td><td>A · 4.0</td><td>12.0</td></tr>
            <tr><td>Englisch</td><td>3</td><td>B+ · 3.3</td><td>9.9</td></tr>
            <tr><td>Geschichte</td><td>4</td><td>A− · 3.7</td><td>14.8</td></tr>
        </tbody>
      </table>
    </div>
  </section>
)

const CONTENT_BY_LOCALE: Record<Locale, ReactNode> = { en, es, de }

export function GpaCalculatorContent(): ReactNode {
  const { locale } = useApp()
  return CONTENT_BY_LOCALE[locale] ?? en
}
