'use client'

import type { ReactNode } from 'react'
import type { Locale } from '@/lib/i18n'
import { useApp } from '@/components/providers/AppProviders'

// ──────────────────────────── en ────────────────────────────
const en: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>What Is This Tool?</h2>
    <p>This tool encodes text as binary — each character becomes one or more 8-bit bytes (1s and 0s). Useful for learning how computers represent text, or for low-level data inspection.</p>
    <div>
      <h2>ASCII Reference</h2>
      <ul>
        <li>A-Z: 65-90 (01000001-01011010)</li>
        <li>a-z: 97-122 (01100001-01111010)</li>
        <li>0-9: 48-57 (00110000-00111001)</li>
        <li>Space: 32 (00100000)</li>
      </ul>
    </div>
    <div>
      <h2>When You&apos;ll Need This</h2>
      <ul>
        <li>Computer science homework</li>
        <li>Understanding how text is stored</li>
        <li>Debugging low-level data formats</li>
        <li>Creating binary-themed art or messages</li>
      </ul>
    </div>
    <h2>Read the output one byte at a time</h2>
    <p>{"Enter A to get 01000001. Enter é as a single precomposed character and UTF-8 produces two groups, 11000011 10101001. The space between groups separates displayed bytes and is not part of the input. A literal space in the input instead contributes its own 00100000 group. Copy all eight bits of each group when checking a round trip with the binary decoder."}</p>
  </section>
)


// ──────────────────────────── Español ────────────────────────────
const es: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>¿Qué es esta herramienta?</h2>
    <p>Esta herramienta codifica texto como binario — cada carácter pasa a ser uno o más bytes de 8 bits (unos y ceros). Útil para aprender cómo las computadoras representan texto o para la inspección de datos de bajo nivel.</p>
    <div>
      <h2>Referencia ASCII</h2>
      <ul>
        <li>A-Z: 65-90 (01000001-01011010)</li>
        <li>a-z: 97-122 (01100001-01111010)</li>
        <li>0-9: 48-57 (00110000-00111001)</li>
        <li>Espacio: 32 (00100000)</li>
      </ul>
    </div>
    <div>
      <h2>Cuándo lo necesitarás</h2>
      <ul>
        <li>Tareas de informática</li>
        <li>Entender cómo se almacena el texto</li>
        <li>Depurar formatos de datos de bajo nivel</li>
        <li>Crear arte o mensajes con temática binaria</li>
      </ul>
    </div>
  </section>
)

// ──────────────────────────── Deutsch ────────────────────────────
const de: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Was ist dieses Werkzeug?</h2>
    <p>Dieses Werkzeug codiert Text als Binärdaten — jedes Zeichen wird zu einem oder mehreren 8-Bit-Bytes (Einsen und Nullen). Nützlich, um zu lernen, wie Computer Text darstellen, oder für die Inspektion von Daten auf niedriger Ebene.</p>
    <div>
      <h2>ASCII-Referenz</h2>
      <ul>
        <li>A-Z: 65-90 (01000001-01011010)</li>
        <li>a-z: 97-122 (01100001-01111010)</li>
        <li>0-9: 48-57 (00110000-00111001)</li>
        <li>Leerzeichen: 32 (00100000)</li>
      </ul>
    </div>
    <div>
      <h2>Wann du das brauchst</h2>
      <ul>
        <li>Informatik-Hausaufgaben</li>
        <li>Verstehen, wie Text gespeichert wird</li>
        <li>Debuggen von Datenformaten auf niedriger Ebene</li>
        <li>Binärthemen-Kunst oder -Nachrichten erstellen</li>
      </ul>
    </div>
  </section>
)

const CONTENT_BY_LOCALE: Record<Locale, ReactNode> = { en, es, de }

export function TextToBinaryContent(): ReactNode {
  const { locale } = useApp()
  return CONTENT_BY_LOCALE[locale] ?? en
}
