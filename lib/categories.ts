import type { Locale } from './i18n'

export interface CategoryDefinition {
  /** English registry key stored on every ToolMeta. */
  category: string
  /** Stable, language-independent URL segment. */
  slug: string
  /** Short visible introduction for each supported language. */
  intro: Record<Locale, string>
}

/**
 * Canonical category routes. Keep this list in registry-count order so the
 * directory remains stable while slugs stay independent of translated labels.
 */
export const CATEGORY_DEFINITIONS: CategoryDefinition[] = [
  {
    category: 'Finance Calculators', slug: 'finance-calculators',
    intro: {
      en: 'Plan loans, mortgages, taxes, savings, and investments with transparent financial calculators.',
      es: 'Calcula préstamos, hipotecas, impuestos, ahorros e inversiones con fórmulas transparentes.',
      de: 'Berechne Kredite, Hypotheken, Steuern, Ersparnisse und Anlagen mit nachvollziehbaren Formeln.',
    },
  },
  {
    category: 'Developer Tools', slug: 'developer-tools',
    intro: {
      en: 'Format, encode, inspect, and generate code and data with browser-based developer utilities.',
      es: 'Formatea, codifica, inspecciona y genera código y datos directamente en tu navegador.',
      de: 'Formatiere, kodiere, prüfe und erzeuge Code und Daten direkt im Browser.',
    },
  },
  {
    category: 'Text Tools', slug: 'text-tools',
    intro: {
      en: 'Edit, clean, count, convert, and analyze text for writing, publishing, and data preparation.',
      es: 'Edita, limpia, cuenta, convierte y analiza texto para escribir, publicar y preparar datos.',
      de: 'Bearbeite, bereinige, zähle, konvertiere und analysiere Text für Texte, Veröffentlichungen und Daten.',
    },
  },
  {
    category: 'Math Calculators', slug: 'math-calculators',
    intro: {
      en: 'Solve percentages, ratios, statistics, geometry, and everyday math with clear worked results.',
      es: 'Resuelve porcentajes, proporciones, estadística, geometría y cálculos diarios con resultados claros.',
      de: 'Löse Prozent-, Verhältnis-, Statistik-, Geometrie- und Alltagsaufgaben mit klaren Ergebnissen.',
    },
  },
  {
    category: 'Health Calculators', slug: 'health-calculators',
    intro: {
      en: 'Estimate BMI, calories, fitness metrics, and health indicators with explanatory references.',
      es: 'Estima IMC, calorías, métricas de forma física e indicadores de salud con referencias explicativas.',
      de: 'Schätze BMI, Kalorien, Fitnesswerte und Gesundheitsindikatoren mit erläuternden Quellen.',
    },
  },
  {
    category: 'Unit Converters', slug: 'unit-converters',
    intro: {
      en: 'Convert length, weight, temperature, volume, speed, digital storage, and other common units.',
      es: 'Convierte longitud, peso, temperatura, volumen, velocidad, almacenamiento digital y otras unidades.',
      de: 'Rechne Länge, Gewicht, Temperatur, Volumen, Geschwindigkeit, Speichergrößen und weitere Einheiten um.',
    },
  },
  {
    category: 'Home Calculators', slug: 'home-calculators',
    intro: {
      en: 'Estimate renovation materials, household costs, energy use, and home improvement quantities.',
      es: 'Estima materiales de reforma, costes del hogar, consumo de energía y cantidades para mejoras.',
      de: 'Schätze Baumaterialien, Haushaltskosten, Energieverbrauch und Mengen für Heimprojekte.',
    },
  },
  {
    category: 'Web Design Tools', slug: 'web-design-tools',
    intro: {
      en: 'Create CSS, colors, layouts, shadows, gradients, and visual assets for modern web interfaces.',
      es: 'Crea CSS, colores, diseños, sombras, degradados y recursos visuales para interfaces web.',
      de: 'Erstelle CSS, Farben, Layouts, Schatten, Verläufe und visuelle Assets für moderne Weboberflächen.',
    },
  },
  {
    category: 'Business Tools', slug: 'business-tools',
    intro: {
      en: 'Calculate pricing, margins, fees, payroll, invoices, and practical business metrics.',
      es: 'Calcula precios, márgenes, comisiones, nóminas, facturas y métricas prácticas de negocio.',
      de: 'Berechne Preise, Margen, Gebühren, Gehälter, Rechnungen und praktische Geschäftskennzahlen.',
    },
  },
  {
    category: 'Time Calculators', slug: 'time-calculators',
    intro: {
      en: 'Calculate dates, durations, time zones, schedules, reading time, and countdowns.',
      es: 'Calcula fechas, duraciones, zonas horarias, horarios, tiempos de lectura y cuentas atrás.',
      de: 'Berechne Daten, Dauern, Zeitzonen, Zeitpläne, Lesezeiten und Countdowns.',
    },
  },
  {
    category: 'AI Tools', slug: 'ai-tools',
    intro: {
      en: 'Measure tokens, prompts, embeddings, model costs, and AI workload settings.',
      es: 'Mide tokens, prompts, embeddings, costes de modelos y configuraciones de cargas de IA.',
      de: 'Miss Tokens, Prompts, Embeddings, Modellkosten und Einstellungen für KI-Workloads.',
    },
  },
  {
    category: 'Security Tools', slug: 'security-tools',
    intro: {
      en: 'Generate passwords, keys, hashes, and security configurations with local browser processing.',
      es: 'Genera contraseñas, claves, hashes y configuraciones de seguridad localmente en tu navegador.',
      de: 'Erzeuge Passwörter, Schlüssel, Hashes und Sicherheitskonfigurationen lokal im Browser.',
    },
  },
  {
    category: 'Game Tools', slug: 'game-tools',
    intro: {
      en: 'Solve word puzzles, calculate game odds, and use lightweight helpers for casual games.',
      es: 'Resuelve puzles de palabras, calcula probabilidades y utiliza ayudas ligeras para juegos.',
      de: 'Löse Worträtsel, berechne Gewinnchancen und nutze leichte Helfer für Gelegenheitsspiele.',
    },
  },
  {
    category: 'Pet Tools', slug: 'pet-tools',
    intro: {
      en: 'Estimate pet ages, feeding amounts, and everyday care calculations for dogs and cats.',
      es: 'Estima edades, raciones y cálculos de cuidado diario para perros y gatos.',
      de: 'Schätze Tieralter, Futtermengen und alltägliche Pflegewerte für Hunde und Katzen.',
    },
  },
  {
    category: 'Education Calculators', slug: 'education-calculators',
    intro: {
      en: 'Calculate grades, GPA, and academic scores for study planning and progress checks.',
      es: 'Calcula notas, promedios y resultados académicos para planificar y revisar tu progreso.',
      de: 'Berechne Noten, Durchschnitte und akademische Ergebnisse für Lernplanung und Fortschritt.',
    },
  },
  {
    category: 'PDF Tools', slug: 'pdf-tools',
    intro: {
      en: 'Compress, merge, and split PDF documents with explicit browser-based processing.',
      es: 'Comprime, une y divide documentos PDF con procesamiento explícito en el navegador.',
      de: 'Komprimiere, verbinde und teile PDF-Dokumente mit nachvollziehbarer Browser-Verarbeitung.',
    },
  },
  {
    category: 'Audio & Speech Tools', slug: 'audio-speech-tools',
    intro: {
      en: 'Generate tones, tap BPM, calculate delay times, and convert speech to text in your browser.',
      es: 'Genera tonos, mide BPM, calcula tiempos de retardo y convierte voz en texto en tu navegador.',
      de: 'Erzeuge Töne, messe BPM, berechne Delay-Zeiten und wandle Sprache direkt im Browser in Text um.',
    },
  },
  {
    category: 'Electronics Tools', slug: 'electronics-tools',
    intro: {
      en: 'Size resistors, apply Ohm’s law, read resistor color bands, and solve voltage dividers.',
      es: 'Calcula resistencias, ley de Ohm, códigos de colores y divisores de tensión.',
      de: 'Berechne Widerstände, Ohmsches Gesetz, Farbcodes und Spannungsteiler.',
    },
  },
  {
    category: 'Weather & Climate Tools', slug: 'weather-climate-tools',
    intro: {
      en: 'Estimate wind chill, heat index, and dew point from air temperature and humidity.',
      es: 'Estima sensación térmica por viento, índice de calor y punto de rocío.',
      de: 'Berechne Windchill, Hitzeindex und Taupunkt aus Temperatur und Luftfeuchtigkeit.',
    },
  },
]

const BY_CATEGORY = new Map(CATEGORY_DEFINITIONS.map((entry) => [entry.category, entry]))
const BY_SLUG = new Map(CATEGORY_DEFINITIONS.map((entry) => [entry.slug, entry]))

export function getCategoryDefinition(category: string): CategoryDefinition | undefined {
  return BY_CATEGORY.get(category)
}

export function getCategoryBySlug(slug: string): CategoryDefinition | undefined {
  return BY_SLUG.get(slug)
}

export function getCategorySlug(category: string): string {
  const definition = getCategoryDefinition(category)
  if (!definition) throw new Error(`Missing category route definition: ${category}`)
  return definition.slug
}

export function getCategoryPath(category: string): string {
  return `/category/${getCategorySlug(category)}/`
}
