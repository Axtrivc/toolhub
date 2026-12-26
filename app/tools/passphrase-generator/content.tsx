'use client'

import type { ReactNode } from 'react'
import type { Locale } from '@/lib/i18n'
import { useApp } from '@/components/providers/AppProviders'

/**
 * PassphraseGenerator 长文正文 —— 三语 dispatcher
 *
 * en 分支与英文站渲染输出一致。es/de 仅客户端 hydration 后切换。
 */

// ──────────────────────────── en ────────────────────────────
const en: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Why words beat symbols</h2>
    <p>A random 10-character password with symbols carries about 65 bits of entropy but costs you a minute to type correctly. A five-word passphrase from the EFF 7,776-word list carries about 64.6 bits and reads like a sentence fragment. For master passwords and phone keyboards, length you can remember wins over density you cannot.</p>
    <h2>How the entropy math works</h2>
    <p>Each word is a uniform pick from the 7,776 options in the official EFF Large Wordlist, so every word contributes log2(7,776) ≈ 12.92 bits — four words give ~51.7 bits, six give ~77.5, and ten give ~129.2. A trailing digit adds log2(10) ≈ 3.32 bits. Capitalization is left out of the estimate to stay conservative.</p>
    <h2>Choosing your word count</h2>
    <p>Security teams generally recommend 75-80 bits for high-value accounts (email, password manager, crypto), which means six or seven words here (~77.5–90.5 bits). Three to four words (~39–52 bits) is only for low-stakes logins where a reset costs nothing. For site logins that cap password length, use a character-based password generator instead.</p>
    <h2>The mistakes that undo a good passphrase</h2>
    <p>Reusing one passphrase across sites, choosing words from a famous quote or song lyric (attackers test those first), or writing it on a sticky note. The generator draws with the Web Crypto API locally — nothing is transmitted, so the passphrase is only as exposed as the place you store it.</p>
  </section>
)


// ──────────────────────────── Español ────────────────────────────
const es: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Por qué las palabras ganan a los símbolos</h2>
    <p>Una contraseña aleatoria de 10 caracteres con símbolos ronda los 65 bits de entropía, pero te cuesta un minuto teclearla bien. Cinco palabras de la lista EFF de 7.776 suman unos 64,6 bits y se leen como media frase. Para contraseñas maestras y teclados de móvil, la longitud que recuerdas gana a la densidad que no.</p>
    <h2>Cómo funciona la entropía</h2>
    <p>Cada palabra se sortea uniformemente entre 7.776 opciones de la lista oficial EFF, así que aporta log2(7.776) ≈ 12,92 bits — seis palabras dan ~77,5 y siete ~90,5. Un dígito final añade log2(10) ≈ 3,32 bits. La mayúscula se excluye para ser conservadores.</p>
    <h2>Elegir cuántas palabras</h2>
    <p>Los equipos de seguridad suelen recomendar 75-80 bits para cuentas valiosas (correo, gestor de contraseñas, cripto): aquí, nueve o diez palabras. Cuatro o cinco (32-40 bits) bastan para inicios de sesión de usar y tirar. Si el sitio limita la longitud, usa un generador de contraseñas de caracteres.</p>
    <h2>Los errores que arruinan una buena frase</h2>
    <p>Reutilizarla entre sitios, sacar palabras de una cita o una canción (los atacantes lo prueban primero) o pegarla en una nota adhesiva. El sorteo usa la Web Crypto API en local — no se transmite nada, así que la frase solo está tan expuesta como el lugar donde la guardas.</p>
  </section>
)

// ──────────────────────────── Deutsch ────────────────────────────
const de: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Warum Wörter Symbole schlagen</h2>
    <p>Ein zufälliges 10-Zeichen-Passwort mit Symbolen trägt rund 65 Bits Entropie, kostet dich aber eine Minute sauberen Tippens. Fünf Wörter aus der 7.776-Wort-EFF-Liste bringen rund 64,6 Bits und lesen sich wie ein halber Satz. Für Master-Passwörter und Handytastaturen schlägt Merkbarkeit die Dichte.</p>
    <h2>Wie die Entropie rechnet</h2>
    <p>Jedes Wort ist eine gleichmäßige Wahl aus 7.776 Optionen der offiziellen EFF-Liste und trägt log2(7.776) ≈ 12,92 Bits bei — sechs Wörter geben ~77,5, sieben ~90,5. Eine Endziffer addiert log2(10) ≈ 3,32 Bits. Großschreibung wird konservativ ausgelassen.</p>
    <h2>Die Wortanzahl wählen</h2>
    <p>Für wertvolle Konten (Mail, Passwort-Manager, Krypto) empfehlen Sicherheitsteams meist 75-80 Bits — hier neun oder zehn Wörter. Vier bis fünf Wörter (32-40 Bits) reichen für Wegwerf-Logins. Begrenzt die Seite die Passwortlänge, nimm einen zeichenbasierten Passwort-Generator.</p>
    <h2>Die Fehler, die eine gute Passphrase ruinieren</h2>
    <p>Sie über Sites wiederzuverwenden, Wörter aus berühmten Zitaten oder Songtexten zu nehmen (Angreifer probieren das zuerst) oder sie auf einen Klebezettel zu schreiben. Die Auslosung läuft lokal über die Web-Crypto-API — nichts wird übertragen, also ist die Passphrase nur so exponiert wie ihr Aufbewahrungsort.</p>
  </section>
)

const CONTENT_BY_LOCALE: Record<Locale, ReactNode> = { en, es, de }

export function PassphraseGeneratorContent(): ReactNode {
  const { locale } = useApp()
  return CONTENT_BY_LOCALE[locale] ?? en
}
