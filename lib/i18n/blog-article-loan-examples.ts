import type { LocalizedArticle } from './blog-articles'

export const payoffBox: LocalizedArticle = {
  "en": {
    "articleTitle": {
      "en": "Reading the 36-Month Payoff Box",
      "es": "Cómo leer la estimación de pago a 36 meses",
      "de": "Die 36-Monats-Angabe auf der Kartenabrechnung"
    },
    "breadcrumbTitle": {
      "en": "Reading the 36-Month Payoff Box",
      "es": "Cómo leer la estimación de pago a 36 meses",
      "de": "Die 36-Monats-Angabe auf der Kartenabrechnung"
    },
    "readMinutes": 3,
    "lead": "Find the minimum due, then compare the declining minimum with a fixed three-year payment on the same $5,000 balance.",
    "sections": [
      {
        "heading": "Read the two estimates",
        "blocks": [
          "Start with the statement balance, the minimum due and its due date. The minimum row assumes future payments follow the issuer’s minimum formula and you stop using the card. The three-year row estimates a level monthly payment on the same starting balance. The amount due this cycle still comes from the statement."
        ]
      },
      {
        "heading": "Test a $5,000 balance at 19.99%",
        "blocks": [
          {
            "table": {
              "headers": [
                "Payment rule",
                "First payment",
                "Months",
                "Total interest"
              ],
              "rows": [
                [
                  "2% / $25",
                  "$100.00",
                  "523",
                  "$20,151.45"
                ],
                [
                  "36 ×",
                  "$185.79",
                  "36",
                  "$1,688.53"
                ]
              ]
            }
          },
          "In the minimum-payment tool, enter 2% and leave the $25 floor in place. The first month costs $83.29 in interest and reduces principal by $16.71. For the fixed row, enter $5,000, 19.99% and three years in the loan calculator. Its monthly rate is APR divided by 1,200. Both models keep unrounded intermediate values and display cents."
        ]
      },
      {
        "heading": "When the box differs",
        "blocks": [
          "Different balance categories, issuer rules and rounding can change a statement estimate. Regulation Z allows exceptions, including when the rounded minimum-only estimate is already three years or less. Appendix M1 specifies the disclosure assumptions. The site stops its minimum simulation after 600 months. Neither figure is a payoff quote for a particular date."
        ]
      },
      {
        "heading": "Change the rule before comparing the dates",
        "blocks": [
          "Keep the $5,000 balance, 19.99% APR and $25 floor. Change only the minimum percentage. Both rows accrue the same first month of interest. The larger payment immediately sends more money to principal, so future interest accrues on a smaller balance.",
          {
            "table": {
              "headers": [
                "Minimum",
                "First payment",
                "First principal",
                "Months",
                "Total interest"
              ],
              "rows": [
                [
                  "2%",
                  "$100.00",
                  "$16.71",
                  "523",
                  "$20,151.45"
                ],
                [
                  "3%",
                  "$150.00",
                  "$66.71",
                  "183",
                  "$5,595.31"
                ]
              ]
            }
          }
        ]
      },
      {
        "heading": "Reconcile the result with your statement",
        "blocks": [
          "Start with the closing balance from the same billing cycle as the payoff box. Find the issuer’s minimum-payment rule in the agreement. If it adds interest and fees to a percentage of principal, this percentage-of-balance simulation cannot reproduce it. A promotional balance expiring mid-plan also needs a schedule with the rate change.",
          "Enter the balance and annual rate in the minimum-payment tool, then compare its first payment with the amount due. In the loan tool, use the same balance and rate with a three-year term for the level-payment illustration. If the first payment already differs, record the rule that differs before interpreting the payoff date. For an actual final payment on a particular day, ask the issuer for a dated payoff amount."
        ]
      }
    ]
  },
  "es": {
    "articleTitle": {
      "en": "Reading the 36-Month Payoff Box",
      "es": "Cómo leer la estimación de pago a 36 meses",
      "de": "Die 36-Monats-Angabe auf der Kartenabrechnung"
    },
    "breadcrumbTitle": {
      "en": "Reading the 36-Month Payoff Box",
      "es": "Cómo leer la estimación de pago a 36 meses",
      "de": "Die 36-Monats-Angabe auf der Kartenabrechnung"
    },
    "readMinutes": 3,
    "lead": "Localiza el mínimo exigido y compara el mínimo decreciente con una cuota fija a tres años para un saldo de 5.000 dólares.",
    "sections": [
      {
        "heading": "Lee las dos estimaciones",
        "blocks": [
          "Busca el saldo, el mínimo y la fecha de vencimiento. La primera fila supone que dejas de usar la tarjeta y pagas el mínimo de tu emisor cada mes. La fila de tres años estima una cuota constante sobre el mismo saldo. El mínimo exigido este mes figura por separado."
        ]
      },
      {
        "heading": "Prueba un saldo de 5.000 dólares al 19,99%",
        "blocks": [
          {
            "table": {
              "headers": [
                "Regla",
                "Primer pago",
                "Meses",
                "Interés total"
              ],
              "rows": [
                [
                  "2% / $25",
                  "$100.00",
                  "523",
                  "$20,151.45"
                ],
                [
                  "36 ×",
                  "$185.79",
                  "36",
                  "$1,688.53"
                ]
              ]
            }
          },
          "Introduce un mínimo del 2% con un suelo de $25. El primer mes destina $83,29 a intereses y $16,71 a principal. Para la segunda fila usa el calculador de préstamos con $5.000, 19,99% y tres años. El tipo mensual es el porcentaje anual dividido por 1.200. Los resultados se redondean a centavos al mostrarse."
        ]
      },
      {
        "heading": "Por qué cambia la estimación",
        "blocks": [
          "Las categorías de saldo y el redondeo pueden cambiar la estimación. Regulation Z prevé excepciones, por ejemplo si el plazo redondeado pagando el mínimo ya es de tres años o menos. El apéndice M1 define los supuestos de la divulgación. La simulación del sitio se detiene a los 600 meses."
        ]
      },
      {
        "heading": "Cambia la regla antes de comparar fechas",
        "blocks": [
          "Mantén el saldo de $5.000, la tasa del 19,99% y el mínimo de $25. Cambia solo el porcentaje. El interés del primer mes coincide en ambas filas. Con el pago mayor amortizas más capital y los intereses siguientes se calculan sobre un saldo menor.",
          {
            "table": {
              "headers": [
                "Mínimo",
                "Primer pago",
                "Capital amortizado",
                "Meses",
                "Intereses"
              ],
              "rows": [
                [
                  "2%",
                  "$100.00",
                  "$16.71",
                  "523",
                  "$20,151.45"
                ],
                [
                  "3%",
                  "$150.00",
                  "$66.71",
                  "183",
                  "$5,595.31"
                ]
              ]
            }
          }
        ]
      },
      {
        "heading": "Comprueba la estimación con tu extracto",
        "blocks": [
          "Usa el saldo al cierre del mismo ciclo que la estimación. Busca en el contrato cómo calcula el emisor el mínimo. Si suma intereses y comisiones a un porcentaje del capital, este simulador de porcentaje sobre saldo no reproduce esa regla. Una promoción que vence durante el plan exige incorporar el cambio de tasa.",
          "Introduce saldo y tasa en la herramienta de pago mínimo y contrasta el primer pago con el importe exigido. En la calculadora de préstamos usa los mismos datos a tres años para simular la cuota fija. Si el primer pago ya difiere, identifica la regla antes de interpretar la fecha final. Para liquidar en un día concreto pide al emisor el saldo de cancelación para esa fecha."
        ]
      }
    ]
  },
  "de": {
    "articleTitle": {
      "en": "Reading the 36-Month Payoff Box",
      "es": "Cómo leer la estimación de pago a 36 meses",
      "de": "Die 36-Monats-Angabe auf der Kartenabrechnung"
    },
    "breadcrumbTitle": {
      "en": "Reading the 36-Month Payoff Box",
      "es": "Cómo leer la estimación de pago a 36 meses",
      "de": "Die 36-Monats-Angabe auf der Kartenabrechnung"
    },
    "readMinutes": 2,
    "lead": "Vergleiche den sinkenden Mindestbetrag mit einer festen Dreijahresrate für denselben Saldo von 5.000 Dollar.",
    "sections": [
      {
        "heading": "Die beiden Schätzungen lesen",
        "blocks": [
          "Suche Saldo, Mindestbetrag und Fälligkeit. Die erste Zeile setzt voraus, dass du keine weiteren Umsätze tätigst und jeweils den Mindestbetrag des Herausgebers zahlst. Die Dreijahreszeile schätzt eine konstante Rate auf denselben Saldo. Der für diesen Monat fällige Betrag steht separat."
        ]
      },
      {
        "heading": "Beispiel mit 5.000 Dollar bei 19,99 %",
        "blocks": [
          {
            "table": {
              "headers": [
                "Regel",
                "Erste Rate",
                "Monate",
                "Gesamtzinsen"
              ],
              "rows": [
                [
                  "2% / $25",
                  "$100.00",
                  "523",
                  "$20,151.45"
                ],
                [
                  "36 ×",
                  "$185.79",
                  "36",
                  "$1,688.53"
                ]
              ]
            }
          },
          "Setze den Mindestanteil auf 2 % bei einer Untergrenze von 25 Dollar. Die erste Zahlung enthält 83,29 Dollar Zinsen und 16,71 Dollar Tilgung. Für die feste Rate im Kreditrechner gib 5.000 Dollar, 19,99 % und drei Jahre ein. Der Monatszins ist der Jahresprozentsatz geteilt durch 1.200. Erst die Anzeige rundet auf Cent."
        ]
      },
      {
        "heading": "Warum die Abrechnung abweichen kann",
        "blocks": [
          "Saldoarten, Vertragsregeln und Rundung können das Ergebnis verändern. Regulation Z sieht Ausnahmen vor, etwa bei einer gerundeten Laufzeit von höchstens drei Jahren mit Mindestzahlungen. Anhang M1 regelt die Annahmen. Die Simulation der Mindestzahlung endet hier spätestens nach 600 Monaten."
        ]
      },
      {
        "heading": "Zuerst die Mindestzahlungsregel prüfen",
        "blocks": [
          "Saldo von 5.000 Dollar, Jahreszins von 19,99 % und Untergrenze von 25 Dollar bleiben gleich. Ändere nur den Prozentsatz. Der Zins im ersten Monat bleibt gleich. Eine höhere Tilgung senkt den Saldo, auf den künftig Zinsen anfallen.",
          {
            "table": {
              "headers": [
                "Mindestsatz",
                "Erste Rate",
                "Erste Tilgung",
                "Monate",
                "Gesamtzins"
              ],
              "rows": [
                [
                  "2%",
                  "$100.00",
                  "$16.71",
                  "523",
                  "$20,151.45"
                ],
                [
                  "3%",
                  "$150.00",
                  "$66.71",
                  "183",
                  "$5,595.31"
                ]
              ]
            }
          }
        ]
      },
      {
        "heading": "Das Ergebnis mit der Abrechnung abgleichen",
        "blocks": [
          "Verwende den Abschlusssaldo der Abrechnung mit dem Rückzahlungsfeld. Prüfe im Vertrag die Formel für den Mindestbetrag. Addiert die Bank Zinsen und Gebühren zu einem Anteil der Tilgung, lässt sich die Rechnung mit einem festen Prozentsatz des Saldos nicht nachbilden. Bei einem auslaufenden Aktionszins muss auch der Zinswechsel modelliert werden.",
          "Gib Saldo und Jahreszins im Mindestzahlungsrechner ein und vergleiche die erste Rate mit dem fälligen Betrag. Im Kreditrechner verwendest du denselben Saldo und Zins mit drei Jahren Laufzeit für die feste Rate. Weicht schon die erste Rate ab, kläre zuerst die Vertragsregel. Für eine tatsächliche Ablösung frage den Herausgeber nach dem Betrag zum gewünschten Stichtag."
        ]
      }
    ]
  }
}

export const carTerms: LocalizedArticle = {
  "en": {
    "articleTitle": {
      "en": "36, 48 or 60 Months on the Same Car Loan",
      "es": "36, 48 o 60 meses para el mismo coche",
      "de": "36, 48 oder 60 Monate für denselben Autokredit"
    },
    "breadcrumbTitle": {
      "en": "36, 48 or 60 Months on the Same Car Loan",
      "es": "36, 48 o 60 meses para el mismo coche",
      "de": "36, 48 oder 60 Monate für denselben Autokredit"
    },
    "readMinutes": 2,
    "lead": "Compare three repayment terms on a $20,000 car loan at 6%. The longest term frees up monthly cash and adds interest.",
    "sections": [
      {
        "heading": "Hold the purchase fixed",
        "blocks": [
          "Enter a $25,000 vehicle price, $5,000 down, zero trade-in and zero sales tax in the auto loan calculator. The amount financed is $20,000 in all three rows. Assume a fixed 6% annual rate, no fees and one payment at the end of each month. Change only the term."
        ]
      },
      {
        "heading": "Compare the payments",
        "blocks": [
          {
            "table": {
              "headers": [
                "Months",
                "Monthly payment",
                "Total interest"
              ],
              "rows": [
                [
                  "36",
                  "$608.44",
                  "$1,903.79"
                ],
                [
                  "48",
                  "$469.70",
                  "$2,545.63"
                ],
                [
                  "60",
                  "$386.66",
                  "$3,199.36"
                ]
              ]
            }
          },
          "Extending from 36 to 60 months cuts the displayed payment by $221.78 and adds $1,295.57 of interest. The 48-month term falls between them. Run the general loan calculator with the same principal and terms of three, four and five years to reproduce the rows."
        ]
      },
      {
        "heading": "Rebuild the comparison from an offer",
        "blocks": [
          "For principal P, monthly rate r and n payments, payment = P × r / (1 − (1 + r)⁻ⁿ). Total interest is n times the unrounded payment minus P. The table rounds dollars to cents only for display. If a dealer rolls taxes, an add-on or existing debt into the loan, replace P with the actual amount financed before comparing terms."
        ]
      },
      {
        "heading": "Separate the tax base from the cash down",
        "blocks": [
          "Keep the $25,000 vehicle price and 6% interest rate. This time use $3,000 cash down and a $2,000 trade-in. Select 6% sales tax. The tool subtracts the trade-in from the tax base, then finances the resulting $1,380 tax. Cash down reduces borrowing after tax. Fees are zero in these examples.",
          {
            "table": {
              "headers": [
                "Months",
                "Financed",
                "Monthly",
                "Total interest"
              ],
              "rows": [
                [
                  "36",
                  "$21,380.00",
                  "$650.42",
                  "$2,035.16"
                ],
                [
                  "60",
                  "$21,380.00",
                  "$413.34",
                  "$3,420.12"
                ]
              ]
            }
          }
        ]
      },
      {
        "heading": "Read an offer in the order it is priced",
        "blocks": [
          "Copy the cash price before looking at the monthly payment. List optional products, outstanding debt on the trade-in, taxes and dealer fees separately. Check the lender’s amount financed against the tool before switching the term selector. If local rules tax the full price or a fee is paid up front, use the actual financed amount in the loan calculator to compare terms.",
          "Check the amortization table at the month when you expect to sell. An affordable monthly figure can still leave an outstanding balance above the resale price. A lease, a balloon payment or a contract with a different last payment needs its own cash-flow schedule."
        ]
      }
    ]
  },
  "es": {
    "articleTitle": {
      "en": "36, 48 or 60 Months on the Same Car Loan",
      "es": "36, 48 o 60 meses para el mismo coche",
      "de": "36, 48 oder 60 Monate für denselben Autokredit"
    },
    "breadcrumbTitle": {
      "en": "36, 48 or 60 Months on the Same Car Loan",
      "es": "36, 48 o 60 meses para el mismo coche",
      "de": "36, 48 oder 60 Monate für denselben Autokredit"
    },
    "readMinutes": 2,
    "lead": "Compara tres plazos para financiar $20.000 al 6% y observa el coste de reducir la cuota.",
    "sections": [
      {
        "heading": "Mantén constante la compra",
        "blocks": [
          "Introduce un precio de $25.000, una entrada de $5.000, sin vehículo entregado ni impuesto. El capital financiado es $20.000 en las tres filas. Usa un tipo anual fijo del 6%, sin comisiones, con pagos mensuales vencidos. Cambia solo el plazo."
        ]
      },
      {
        "heading": "Compara las cuotas",
        "blocks": [
          {
            "table": {
              "headers": [
                "Meses",
                "Cuota mensual",
                "Interés total"
              ],
              "rows": [
                [
                  "36",
                  "$608.44",
                  "$1,903.79"
                ],
                [
                  "48",
                  "$469.70",
                  "$2,545.63"
                ],
                [
                  "60",
                  "$386.66",
                  "$3,199.36"
                ]
              ]
            }
          },
          "Pasar de 36 a 60 meses reduce la cuota mostrada en $221,78 y añade $1.295,57 de intereses. El plazo de 48 meses queda entre ambos. Repite el cálculo con el mismo capital y tres, cuatro o cinco años en el calculador de préstamos."
        ]
      },
      {
        "heading": "Repite la comparación con una oferta",
        "blocks": [
          "Con capital P, tipo mensual r y n pagos, cuota = P × r / (1 − (1 + r)⁻ⁿ). El interés total es n por la cuota sin redondear menos P. La tabla muestra centavos. Si se financian impuestos, extras o deuda anterior, usa el capital real de la oferta."
        ]
      },
      {
        "heading": "Separa la base imponible de la entrada",
        "blocks": [
          "Mantén el precio de $25.000 y el interés del 6%. Usa $3.000 de entrada y $2.000 por el vehículo entregado. Introduce un impuesto del 6%. La herramienta descuenta el vehículo entregado de la base y financia los $1.380 de impuesto. La entrada reduce el préstamo después del impuesto. Los ejemplos no incluyen comisiones.",
          {
            "table": {
              "headers": [
                "Meses",
                "Capital",
                "Cuota",
                "Intereses"
              ],
              "rows": [
                [
                  "36",
                  "$21,380.00",
                  "$650.42",
                  "$2,035.16"
                ],
                [
                  "60",
                  "$21,380.00",
                  "$413.34",
                  "$3,420.12"
                ]
              ]
            }
          }
        ]
      },
      {
        "heading": "Lee la oferta en el orden del cálculo",
        "blocks": [
          "Copia el precio al contado antes de mirar la cuota. Anota por separado extras, deuda pendiente del vehículo entregado, impuestos y comisiones. Contrasta el capital con el de la oferta antes de cambiar el plazo. Si tu jurisdicción grava el precio completo o pagas un cargo al inicio, compara los plazos en la calculadora de préstamos con el capital real.",
          "Consulta la tabla de amortización en el mes en que esperas vender. Una cuota asumible puede dejar un saldo pendiente superior al valor de reventa. Un arrendamiento, una cuota final elevada o un último pago distinto requieren su propio calendario."
        ]
      }
    ]
  },
  "de": {
    "articleTitle": {
      "en": "36, 48 or 60 Months on the Same Car Loan",
      "es": "36, 48 o 60 meses para el mismo coche",
      "de": "36, 48 oder 60 Monate für denselben Autokredit"
    },
    "breadcrumbTitle": {
      "en": "36, 48 or 60 Months on the Same Car Loan",
      "es": "36, 48 o 60 meses para el mismo coche",
      "de": "36, 48 oder 60 Monate für denselben Autokredit"
    },
    "readMinutes": 2,
    "lead": "Vergleiche drei Laufzeiten für 20.000 Dollar bei 6 % und die Zinskosten einer kleineren Rate.",
    "sections": [
      {
        "heading": "Den Kaufpreis konstant halten",
        "blocks": [
          "Gib 25.000 Dollar Kaufpreis, 5.000 Dollar Anzahlung, keine Inzahlungnahme und keine Umsatzsteuer ein. So bleiben 20.000 Dollar Kreditbetrag. Verwende einen festen Jahreszins von 6 %, keine Gebühren und Zahlungen am Monatsende. Ändere nur die Laufzeit."
        ]
      },
      {
        "heading": "Raten vergleichen",
        "blocks": [
          {
            "table": {
              "headers": [
                "Monate",
                "Monatsrate",
                "Gesamtzinsen"
              ],
              "rows": [
                [
                  "36",
                  "$608.44",
                  "$1,903.79"
                ],
                [
                  "48",
                  "$469.70",
                  "$2,545.63"
                ],
                [
                  "60",
                  "$386.66",
                  "$3,199.36"
                ]
              ]
            }
          },
          "Von 36 auf 60 Monate sinkt die angezeigte Rate um 221,78 Dollar. Die Zinsen steigen um 1.295,57 Dollar. 48 Monate liegen dazwischen. Im Kreditrechner liefern drei, vier und fünf Jahre bei gleichem Kapital dieselben Werte."
        ]
      },
      {
        "heading": "Ein Angebot nachrechnen",
        "blocks": [
          "Bei Kapital P, Monatszins r und n Raten gilt Rate = P × r / (1 − (1 + r)⁻ⁿ). Die Gesamtzinsen sind n mal die ungerundete Rate minus P. Die Tabelle zeigt Cent. Werden Steuern, Zubehör oder Altschulden mitfinanziert, setze den tatsächlichen Kreditbetrag ein."
        ]
      },
      {
        "heading": "Steuerbasis und Anzahlung getrennt erfassen",
        "blocks": [
          "Fahrzeugpreis von 25.000 Dollar und Kreditzins von 6 % bleiben gleich. Gib 3.000 Dollar Anzahlung, 2.000 Dollar Inzahlungnahme und 6 % Verkaufssteuer ein. Der Rechner zieht die Inzahlungnahme von der Steuerbasis ab und finanziert die Steuer von 1.380 Dollar mit. Die Baranzahlung reduziert danach den Kreditbetrag. Gebühren sind hier null.",
          {
            "table": {
              "headers": [
                "Monate",
                "Kreditbetrag",
                "Rate",
                "Gesamtzins"
              ],
              "rows": [
                [
                  "36",
                  "$21,380.00",
                  "$650.42",
                  "$2,035.16"
                ],
                [
                  "60",
                  "$21,380.00",
                  "$413.34",
                  "$3,420.12"
                ]
              ]
            }
          }
        ]
      },
      {
        "heading": "Ein Angebot Schritt für Schritt prüfen",
        "blocks": [
          "Übernimm zuerst den Barpreis. Trenne Extras, Restschuld des Altwagens, Steuern und Händlergebühren. Gleiche den Kreditbetrag mit dem Angebot ab, bevor du die Laufzeit änderst. Wird vor Ort der volle Kaufpreis besteuert oder eine Gebühr sofort bezahlt, verwende zum Laufzeitvergleich den tatsächlichen Kreditbetrag im Kreditrechner.",
          "Lies die Restschuld im geplanten Verkaufsmonat in der Tilgungstabelle ab. Auch bei tragbarer Rate kann sie über dem Wiederverkaufswert liegen. Leasing, Ballonfinanzierung und abweichende Schlussraten erfordern einen eigenen Zahlungsplan."
        ]
      }
    ]
  }
}

export const ratePoint: LocalizedArticle = {
  "en": {
    "articleTitle": {
      "en": "What One Rate Point Does to a Loan",
      "es": "Qué cambia un punto de interés en un préstamo",
      "de": "Was ein Prozentpunkt beim Kredit verändert"
    },
    "breadcrumbTitle": {
      "en": "What One Rate Point Does to a Loan",
      "es": "Qué cambia un punto de interés en un préstamo",
      "de": "Was ein Prozentpunkt beim Kredit verändert"
    },
    "readMinutes": 2,
    "lead": "Compare a 6% offer with a 7% offer on $20,000 over five years, holding fees and principal fixed.",
    "sections": [
      {
        "heading": "Use the same loan in both columns",
        "blocks": [
          "Enter $20,000 principal and five years. Run at 6%, then at 7%, keeping the same 60 end-of-month payments and zero fees. These examples treat the entered rate as the fixed annual interest rate. On a real disclosure the APR can include finance charges, so also compare amount financed and total of payments."
        ]
      },
      {
        "heading": "Compare dollars as well as percentages",
        "blocks": [
          {
            "table": {
              "headers": [
                "Annual rate",
                "Monthly payment",
                "Total interest",
                "Total paid"
              ],
              "rows": [
                [
                  "6%",
                  "$386.66",
                  "$3,199.36",
                  "$23,199.36"
                ],
                [
                  "7%",
                  "$396.02",
                  "$3,761.44",
                  "$23,761.44"
                ]
              ]
            }
          },
          "The displayed monthly difference is $9.36. Over the full term the extra interest is $562.08 using the displayed totals. Multiplying $9.36 by 60 loses the fractions of cents retained in the schedule. Each month interest is the opening balance times the annual rate divided by 12, expressed as a decimal."
        ]
      },
      {
        "heading": "Choose the denominator",
        "blocks": [
          "Subtracting 6% from 7% gives one percentage point. Dividing that difference by the starting rate of 6% gives a 16.67% relative increase in rate. For the payment change, use $386.66 as the denominator instead. The payment rose about 2.42%. These percentages answer different questions about the same pair of offers."
        ]
      },
      {
        "heading": "What if the lower rate finances a fee?",
        "blocks": [
          "Keep the same purchase and five-year term. Add a $1,000 financed charge to the 6% offer and leave the 7% offer fee-free. Use the resulting principal as the loan amount. The lower-rate loan has less interest but requires more money in total to pay for the same purchase.",
          {
            "table": {
              "headers": [
                "Rate / principal",
                "Monthly",
                "Interest",
                "Total payments"
              ],
              "rows": [
                [
                  "6% / $21,000",
                  "$405.99",
                  "$3,359.33",
                  "$24,359.33"
                ],
                [
                  "7% / $20,000",
                  "$396.02",
                  "$3,761.44",
                  "$23,761.44"
                ]
              ]
            }
          }
        ]
      },
      {
        "heading": "Compare two real offers",
        "blocks": [
          "Enter the contract interest rate, amount borrowed and repayment term for the first offer. Save the monthly payment, total interest and total paid. Repeat for the second. Add any fees paid in cash to the corresponding total payments separately. A financed fee is already in the principal. Counting it again would overstate the cost.",
          "The full-term totals assume you make every scheduled payment. For a planned early payoff, compare cash already paid plus the remaining balance on the same date and any contractual payoff fee. An adjustable rate, an interest-only period or different payment dates require a schedule that represents those terms."
        ]
      }
    ]
  },
  "es": {
    "articleTitle": {
      "en": "What One Rate Point Does to a Loan",
      "es": "Qué cambia un punto de interés en un préstamo",
      "de": "Was ein Prozentpunkt beim Kredit verändert"
    },
    "breadcrumbTitle": {
      "en": "What One Rate Point Does to a Loan",
      "es": "Qué cambia un punto de interés en un préstamo",
      "de": "Was ein Prozentpunkt beim Kredit verändert"
    },
    "readMinutes": 2,
    "lead": "Compara ofertas al 6% y al 7% para $20.000 a cinco años con las mismas comisiones y el mismo capital.",
    "sections": [
      {
        "heading": "Compara el mismo préstamo",
        "blocks": [
          "Introduce $20.000 y cinco años. Cambia el tipo del 6% al 7% sin añadir comisiones y mantén 60 cuotas mensuales vencidas. Aquí el porcentaje introducido es el tipo de interés anual fijo. La APR de una oferta puede incluir cargos. Compara también el importe financiado y los pagos totales."
        ]
      },
      {
        "heading": "Compara importes y porcentajes",
        "blocks": [
          {
            "table": {
              "headers": [
                "Tipo anual",
                "Cuota",
                "Interés total",
                "Total pagado"
              ],
              "rows": [
                [
                  "6%",
                  "$386.66",
                  "$3,199.36",
                  "$23,199.36"
                ],
                [
                  "7%",
                  "$396.02",
                  "$3,761.44",
                  "$23,761.44"
                ]
              ]
            }
          },
          "La diferencia de cuota mostrada es $9,36. La diferencia de intereses totales mostrados es $562,08. Multiplicar $9,36 por 60 pierde las fracciones de centavo que conserva el cálculo. El interés mensual se calcula sobre el saldo inicial con el tipo anual decimal dividido por 12."
        ]
      },
      {
        "heading": "Elige el denominador",
        "blocks": [
          "Restar 6% de 7% da un punto porcentual. Dividir el aumento por el tipo inicial del 6% da un aumento relativo del 16,67%. Para la cuota usa $386,66 como denominador. La cuota sube aproximadamente un 2,42%."
        ]
      },
      {
        "heading": "¿Y si el tipo menor financia una comisión?",
        "blocks": [
          "Mantén la misma compra y el plazo de cinco años. Añade una comisión financiada de $1.000 a la oferta al 6% y deja sin comisión la del 7%. Introduce el capital resultante. La primera genera menos intereses, pero exige más dinero en total por la misma compra.",
          {
            "table": {
              "headers": [
                "Tasa / capital",
                "Cuota",
                "Intereses",
                "Total pagado"
              ],
              "rows": [
                [
                  "6% / $21,000",
                  "$405.99",
                  "$3,359.33",
                  "$24,359.33"
                ],
                [
                  "7% / $20,000",
                  "$396.02",
                  "$3,761.44",
                  "$23,761.44"
                ]
              ]
            }
          }
        ]
      },
      {
        "heading": "Compara dos ofertas reales",
        "blocks": [
          "Introduce el tipo contractual, capital y plazo de la primera oferta. Guarda la cuota, los intereses y el total pagado. Repite con la segunda. Suma a cada total los cargos pagados al contado. Una comisión financiada ya forma parte del capital. Sumarla otra vez exageraría el coste.",
          "Los totales suponen que pagas todas las cuotas. Si prevés liquidar antes, compara lo pagado más el saldo pendiente en la misma fecha y cualquier cargo de cancelación. Una tasa variable, carencia de capital o fechas de pago distintas requieren un calendario que recoja esas condiciones."
        ]
      }
    ]
  },
  "de": {
    "articleTitle": {
      "en": "What One Rate Point Does to a Loan",
      "es": "Qué cambia un punto de interés en un préstamo",
      "de": "Was ein Prozentpunkt beim Kredit verändert"
    },
    "breadcrumbTitle": {
      "en": "What One Rate Point Does to a Loan",
      "es": "Qué cambia un punto de interés en un préstamo",
      "de": "Was ein Prozentpunkt beim Kredit verändert"
    },
    "readMinutes": 2,
    "lead": "Vergleiche 6 % und 7 % bei 20.000 Dollar über fünf Jahre mit gleichem Kapital und gleichen Gebühren.",
    "sections": [
      {
        "heading": "Gleiche Ausgangsdaten verwenden",
        "blocks": [
          "Gib 20.000 Dollar und fünf Jahre ein. Rechne mit 6 % und 7 %, jeweils ohne Gebühren und mit 60 Monatsraten am Monatsende. Hier entspricht der eingegebene Satz dem festen Jahreszins. Der effektive Jahreszins eines Angebots kann Kosten enthalten. Vergleiche auch Kreditbetrag und Gesamtzahlungen."
        ]
      },
      {
        "heading": "Beträge und Prozentsätze vergleichen",
        "blocks": [
          {
            "table": {
              "headers": [
                "Jahreszins",
                "Rate",
                "Gesamtzinsen",
                "Gesamtzahlung"
              ],
              "rows": [
                [
                  "6%",
                  "$386.66",
                  "$3,199.36",
                  "$23,199.36"
                ],
                [
                  "7%",
                  "$396.02",
                  "$3,761.44",
                  "$23,761.44"
                ]
              ]
            }
          },
          "Die angezeigte Monatsrate steigt um 9,36 Dollar. Die Differenz der angezeigten Gesamtzinsen beträgt 562,08 Dollar. Beim Multiplizieren der gerundeten Monatsdifferenz mit 60 gehen Centbruchteile verloren. Monatszinsen ergeben sich aus Anfangssaldo mal dezimalem Jahreszins geteilt durch zwölf."
        ]
      },
      {
        "heading": "Den Bezugswert wählen",
        "blocks": [
          "7 % minus 6 % ergibt einen Prozentpunkt. Bezogen auf den Ausgangszins von 6 % entspricht das einem Anstieg um 16,67 %. Bei der Rate ist der Ausgangswert 386,66 Dollar. Sie steigt um rund 2,42 %."
        ]
      },
      {
        "heading": "Wenn der niedrigere Zins eine Gebühr mitfinanziert",
        "blocks": [
          "Kauf und fünfjährige Laufzeit bleiben gleich. Finanziere beim Angebot mit 6 % zusätzlich eine Gebühr von 1.000 Dollar. Beim Angebot mit 7 % fällt keine Gebühr an. Gib jeweils den resultierenden Kreditbetrag ein. Der niedrigere Zins ergibt weniger Zinsen, aber höhere Gesamtzahlungen für denselben Kauf.",
          {
            "table": {
              "headers": [
                "Zins / Kreditbetrag",
                "Rate",
                "Zinsen",
                "Gesamtzahlungen"
              ],
              "rows": [
                [
                  "6% / $21,000",
                  "$405.99",
                  "$3,359.33",
                  "$24,359.33"
                ],
                [
                  "7% / $20,000",
                  "$396.02",
                  "$3,761.44",
                  "$23,761.44"
                ]
              ]
            }
          }
        ]
      },
      {
        "heading": "Zwei echte Angebote vergleichen",
        "blocks": [
          "Gib Vertragszins, Kreditbetrag und Laufzeit des ersten Angebots ein. Halte Rate, Gesamtzins und Summe der Zahlungen fest. Wiederhole dies für das zweite Angebot. Addiere sofort bezahlte Gebühren separat zur jeweiligen Zahlungssumme. Mitfinanzierte Gebühren sind bereits im Kreditbetrag enthalten.",
          "Die Summen gelten bei Zahlung aller vereinbarten Raten. Bei vorzeitiger Ablösung vergleiche die bis dahin geleisteten Zahlungen zuzüglich Restschuld am selben Stichtag und etwaiger Ablösegebühr. Variable Zinsen, tilgungsfreie Zeiten oder andere Fälligkeiten brauchen einen entsprechenden Zahlungsplan."
        ]
      }
    ]
  }
}
