/**
 * 401k-match-calculator 本地化 bundle —— zh / es / de(B4 家庭与人生大事批)
 * 覆盖: ui。useCases/formula/faqs 缺失自动回退英文。
 */
import type { ToolL10n } from '../tool-l10n'

export const Match401kCalculatorL10n: ToolL10n = {

  es: {
    useCases: ['calcular cuánto vale al año el matching de tu empleador', 'comprobar si tu aporte alcanza el tope del matching', 'saber cuánto «dinero gratis» dejas sobre la mesa', 'decir si conviene subir tu porcentaje de aporte'],
    faqs: [
      { q: '¿Qué significa «50% up to 6%»?', a: 'Por cada dólar que aportas, el empleador añade 50 centavos, pero solo sobre el primer 6% de tu salario. Con 75 000 $ al año y un aporte del 6%, el matching máximo es de 2 250 $; aportando solo el 4%, recibes 1 500 $.' },
      { q: '¿Cómo se calcula el «dinero gratis» perdido?', a: 'El matching máximo menos el matching que recibes hoy. Se acumula año tras año — una década sin llegar al 6% son 7 500 $ aportados por el empleador que rechazaste, sin contar su crecimiento posterior.' },
      { q: '¿Cuál es el límite de aporte en 2027?', a: 'Para empleados menores de 50 años, el límite de aplazamiento elective es de 25 500 $ en 2027 (24 500 $ en 2026). Desde los 50 se suman 8 500 $ de catch-up, o 11 750 $ entre los 60 y los 63 años. El matching lo paga el empleador y no consume tu límite personal, aunque el IRS limita el combined como % del salario.' },
      { q: '¿Afecta el vesting al resultado?', a: 'Sí. La herramienta calcula lo que el empleador «pone»; si te vas antes de cumplir el vesting, puedes perder parte o todo el matching. Lo habitual es cliff de 3-5 años o gradual anual — revisa el documento del plan.' },
    ],
    ui: {
      'chartTitle': 'Dinero anual que entra en tu 401(k)',
      'chartCenter': 'Total anual',
      'preset.0': 'Típico: 50% hasta 6%',
      'preset.1': 'Dólar por dólar hasta 4%',
      'preset.2': 'Generoso: 100% hasta 5%',
      'slice.yourContribution': 'Tu aporte',
      'slice.employerMatch': 'Matching del empleador',
      'slice.unclaimedMatch': 'Matching sin reclamar',
      'in.salary': 'Salario anual',
      'in.contribPct': 'Tu % de aporte',
      'in.matchPct': 'Tasa de matching',
      'in.matchLimitPct': 'Tope salarial del matching',
      'out.yourContribution': 'Tu aporte anual',
      'out.employerMatch': 'Matching anual',
      'out.maxMatch': 'Matching máximo posible',
      'out.unclaimedMatch': 'Dinero gratis perdido',
      'outSub.unclaimedMatch': 'sube tu % para capturarlo',
      'note': '💰 Las fórmulas varían: dólar por dólar (100% up to X%) es la más generosa; 50% up to 6% la más común. El matching se detiene en el tope — aportar de más sigue creciendo a favor de impuestos, pero sin matching extra. Captura el matching antes que cualquier otra cosa. Topes del IRS (2027): aportes propios hasta 25 500 $/año (2026: 24 500 $), más 8 500 $ de catch-up desde los 50 u 11 750 $ entre los 60 y 63 (no modelado); el matching se calcula sobre una retribución de hasta 375 000 $ (2026: 360 000 $).',
      'errInvalid': 'Introduce un salario válido y porcentajes no negativos (matching ≤ 100%)',
    },
  },
  de: {
    useCases: ['ausrechnen, wie viel der Arbeitgeber-Match pro Jahr wert ist', 'prüfen, ob der eigene Beitrag das Match-Limit erreicht', 'sehen, wie viel „gratis Geld“ liegen bleibt', 'entscheiden, ob der eigene Beitragssatz steigen sollte'],
    faqs: [
      { q: 'Was bedeutet „50 % up to 6 %“?', a: 'Zu jedem eingezahlten Dollar legt der Arbeitgeber 50 Cent dazu — aber nur auf die ersten 6% des Gehalts. Bei 75.000 $ Jahresgehalt und 6% Eigenanteil sind das bis zu 2.250 $ Match pro Jahr; bei nur 4% Eigenanteil gibt es 1.500 $.' },
      { q: 'Wie wird das liegen gelassene „gratis Geld“ berechnet?', a: 'Maximaler Match minus tatsächlich erhaltener Match. Das summiert sich: Ein Jahrzehnt unter 6% sind im Beispiel 7.500 $ abgelehnter Arbeitgeberbeitrag — ohne dessen spätere Wertsteigerung.' },
      { q: 'Wie hoch ist die Einzahlungsgrenze 2027?', a: 'Für unter 50-Jährige liegt das Elective-Deferral-Limit 2027 bei 25.500 $ (2026: 24.500 $). Ab 50 kommen 8.500 $ Catch-up dazu, im Alter von 60 bis 63 sogar 11.750 $. Der Match zahlt der Arbeitgeber und zählt nicht gegen dein persönliches Limit; der IRS begrenzt aber die Summe als Prozentsatz des Gehalts.' },
      { q: 'Spielt Vesting eine Rolle?', a: 'Ja. Der Rechner zeigt, was der Arbeitgeber „hineinlegt“ — wer vor Erfüllung der Vesting-Frist geht, verliert Teil oder alles vom Match. Üblich sind Cliff-Vesting über 3-5 Jahre oder jährlich gestaffelt; Details stehen im Plan-Dokument.' },
    ],
    ui: {
      'chartTitle': 'Geld pro Jahr im 401(k)',
      'chartCenter': 'Jahressumme',
      'preset.0': 'Typisch: 50 % bis 6 %',
      'preset.1': 'Dollar für Dollar bis 4 %',
      'preset.2': 'Großzügig: 100 % bis 5 %',
      'slice.yourContribution': 'Deine Einzahlung',
      'slice.employerMatch': 'Arbeitgeber-Match',
      'slice.unclaimedMatch': 'Ungenutzter Match',
      'in.salary': 'Jahresgehalt',
      'in.contribPct': 'Dein Einzahlungssatz',
      'in.matchPct': 'Match-Quote',
      'in.matchLimitPct': 'Gehaltsobergrenze für Match',
      'out.yourContribution': 'Deine Jahreseinzahlung',
      'out.employerMatch': 'Jährlicher Match',
      'out.maxMatch': 'Maximal möglicher Match',
      'out.unclaimedMatch': 'Liegengelassenes Gratis-Geld',
      'outSub.unclaimedMatch': 'mit höherem Satz holbar',
      'note': '💰 Die Formeln variieren: Dollar-für-Dollar (100% up to X%) ist am großzügigsten, 50% up to 6% am häufigsten. Der Match endet am Limit — mehr Einzahlung wächst weiter steuerbegünstigt, aber ohne Zusatz-Match. Erst den Match sichern, dann alles andere. IRS-Grenzen 2027: Eigene Einzahlungen maximal 25.500 $/Jahr (2026: 24.500 $), plus 8.500 $ Catch-up ab 50 bzw. 11.750 $ mit 60–63 (nicht modelliert); der Match wird auf Gehalt bis 375.000 $ berechnet (2026: 360.000 $).',
      'errInvalid': 'Gib ein gültiges Gehalt und nicht-negative Prozente ein (Match ≤ 100%)',
    },
  },
}
