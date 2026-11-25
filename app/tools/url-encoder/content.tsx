'use client'

import type { ReactNode } from 'react'
import type { Locale } from '@/lib/i18n'
import { useApp } from '@/components/providers/AppProviders'

// ──────────────────────────── en ────────────────────────────
const en: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>What Is This Tool?</h2>
    <p>
      URL encoding (also called <strong>percent encoding</strong>) converts special characters
      into a format that&apos;s safe to include in a URL. Spaces become <code>%20</code>,{' '}
      <code>&amp;</code> becomes <code>%26</code>, and so on.
    </p>
    <div>
      <h2>Why URLs Need Encoding</h2>
      <p>
        URLs can only contain a limited set of characters safely. Characters like spaces,
        quotes, <code>&amp;</code>, <code>=</code>, and non-ASCII letters have special meaning
        or aren&apos;t allowed, so they must be encoded to travel through the web reliably.
      </p>
    </div>
    <div>
      <h2>Common Encodings</h2>
      <ul>
        <li>Space → <code>%20</code> (or <code>+</code> in query strings)</li>
        <li><code>&amp;</code> → <code>%26</code></li>
        <li><code>=</code> → <code>%3D</code></li>
        <li><code>?</code> → <code>%3F</code></li>
        <li><code>/</code> → <code>%2F</code></li>
        <li>Accented letters → e.g. %C3%A9 (UTF-8 bytes)</li>
      </ul>
    </div>
    <div>
      <h2>encodeURI vs. encodeURIComponent</h2>
      <p>
        JavaScript has two functions. <code>encodeURI</code> preserves URL-structure
        characters (<code>/ ? &amp; =</code>) for whole URLs. <code>encodeURIComponent</code>{' '}
        encodes everything, for query parameter values. This tool uses the latter, which is
        what you usually want.
      </p>
    </div>

    <div>
      <h2>When You'll Need This</h2>
      <ul>
        <li>Reading encoded URLs from server logs</li>
        <li>Decoding query parameters in analytics data</li>
        <li>Cleaning up scraped or exported URLs</li>
        <li>Debugging URL handling in code</li>
      </ul>
    </div>
    <div>
      <h2>Double Encoding</h2>
      <p>
        Sometimes URLs get encoded twice by accident — a space becomes <code>%2520</code>{' '}
        instead of <code>%20</code>. If decoded text still contains <code>%</code> sequences,
        run it through this tool again to fully decode.
      </p>
    </div>
    <h2>Decode a query value</h2>
    <p>{"In component mode, blue%2Bgreen decodes to blue+green. A literal plus in blue+green remains a plus unless you select the form-data option to treat it as a space. For a value such as a%2Fb, component mode recovers the slash. Full URI mode preserves reserved delimiters so decoding an entire URL does not silently change its path structure."}</p>
  </section>
)


// ──────────────────────────── Español ────────────────────────────
const es: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>¿Qué es esta herramienta?</h2>
    <p>
      La codificación URL (también llamada «codificación porcentual») convierte los caracteres especiales en un formato seguro para incluir en una URL. Los espacios se convierten en <code>%20</code>, <code>&amp;</code> se convierte en <code>%26</code>, y así sucesivamente.
    </p>
    <div>
      <h2>Por qué las URLs necesitan codificación</h2>
      <p>
        Las URLs solo pueden contener de forma segura un conjunto limitado de caracteres. Los caracteres como espacios, comillas, <code>&amp;</code>, <code>=</code> y letras no ASCII tienen un significado especial o no están permitidos, por lo que deben codificarse para viajar por la web de forma fiable.
      </p>
    </div>
    <div>
      <h2>Codificaciones comunes</h2>
      <ul>
        <li>Espacio → <code>%20</code> (o <code>+</code> en cadenas de consulta)</li>
        <li><code>&amp;</code> → <code>%26</code></li>
        <li><code>=</code> → <code>%3D</code></li>
        <li><code>?</code> → <code>%3F</code></li>
        <li><code>/</code> → <code>%2F</code></li>
        <li>ñ → %C3%B1 (bytes UTF-8)</li>
      </ul>
    </div>
    <div>
      <h2>encodeURI frente a encodeURIComponent</h2>
      <p>
        JavaScript tiene dos funciones. <code>encodeURI</code> preserva los caracteres estructurales de la URL (<code>/ ? &amp; =</code>) para URLs completas. <code>encodeURIComponent</code> codifica todo, para valores de parámetros de consulta. Esta herramienta usa la segunda, que es lo que normalmente necesitas.
      </p>
    </div>

    <div>
      <h2>Cuándo lo necesitarás</h2>
      <ul>
        <li>Leer URLs codificadas de los registros del servidor</li>
        <li>Descodificar parámetros de consulta en datos de analítica</li>
        <li>Limpiar URLs extraídas o exportadas</li>
        <li>Depurar el manejo de URLs en código</li>
      </ul>
    </div>
    <div>
      <h2>Doble codificación</h2>
      <p>
        A veces las URLs se codifican dos veces por accidente — un espacio se convierte en <code>%2520</code> en lugar de <code>%20</code>. Si el texto descodificado aún contiene secuencias de <code>%</code>, pásalo por esta herramienta otra vez para descodificarlo por completo.
      </p>
    </div>
  </section>
)

// ──────────────────────────── Deutsch ────────────────────────────
const de: ReactNode = (
  <section className="prose-content mt-10 max-w-3xl">
    <h2>Was ist dieses Werkzeug?</h2>
    <p>
      Die URL-Kodierung (auch Prozentkodierung genannt) wandelt Sonderzeichen in ein Format um, das sich sicher in einer URL verwenden lässt. Leerzeichen werden zu <code>%20</code>, <code>&amp;</code> wird zu <code>%26</code>, und so weiter.
    </p>
    <div>
      <h2>Warum URLs kodiert werden müssen</h2>
      <p>
        URLs können nur einen begrenzten Zeichensatz sicher enthalten. Zeichen wie Leerzeichen, Anführungszeichen, <code>&amp;</code>, <code>=</code> und Nicht-ASCII-Buchstaben haben eine besondere Bedeutung oder sind nicht erlaubt und müssen daher kodiert werden, um zuverlässig durchs Web zu reisen.
      </p>
    </div>
    <div>
      <h2>Häufige Kodierungen</h2>
      <ul>
        <li>Leerzeichen → <code>%20</code> (oder <code>+</code> in Query-Strings)</li>
        <li><code>&amp;</code> → <code>%26</code></li>
        <li><code>=</code> → <code>%3D</code></li>
        <li><code>?</code> → <code>%3F</code></li>
        <li><code>/</code> → <code>%2F</code></li>
        <li>ü → %C3%BC (UTF-8-Bytes)</li>
      </ul>
    </div>
    <div>
      <h2>encodeURI vs. encodeURIComponent</h2>
      <p>
        JavaScript hat zwei Funktionen. <code>encodeURI</code> behält URL-Strukturzeichen (<code>/ ? &amp; =</code>) für komplette URLs bei. <code>encodeURIComponent</code> kodiert alles, für Query-Parameter-Werte. Dieses Werkzeug verwendet letzteres, was meist das Gewünschte ist.
      </p>
    </div>

    <div>
      <h2>Wann du das brauchst</h2>
      <ul>
        <li>Kodierte URLs aus Server-Logs lesen</li>
        <li>Query-Parameter in Analytics-Daten dekodieren</li>
        <li>Externe oder exportierte URLs bereinigen</li>
        <li>URL-Verarbeitung im Code debuggen</li>
      </ul>
    </div>
    <div>
      <h2>Doppelte Kodierung</h2>
      <p>
        Manchmal werden URLs versehentlich doppelt kodiert — ein Leerzeichen wird zu <code>%2520</code> statt <code>%20</code>. Wenn der dekodierte Text noch <code>%</code>-Sequenzen enthält, leite ihn erneut durch dieses Werkzeug, um ihn vollständig zu dekodieren.
      </p>
    </div>
  </section>
)

const CONTENT_BY_LOCALE: Record<Locale, ReactNode> = { en, es, de }

export function URLencoderContent(): ReactNode {
  const { locale } = useApp()
  return CONTENT_BY_LOCALE[locale] ?? en
}
