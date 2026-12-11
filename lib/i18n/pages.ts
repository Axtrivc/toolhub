/**
 * 静态页(about/privacy/contact/terms)i18n 内容数据
 *
 * 结构设计:
 * - 每页按 locale 存一份完整内容(title + description + sections[])
 * - section = { heading, blocks[] }
 * - block 三种形态:
 *   - string —— 渲染为 <p>(纯文本,可能含 {placeholder} 占位的内链)
 *   - { list: string[] } —— 渲染为 <ul>(每项可含占位)
 *   - { heading: string } —— 渲染为 <h3>(子标题,contact 页用)
 * - 内联链接:文本里写 {key},同 section 的 links 字段提供 key→href 映射
 *   渲染器把 {key} 替换为 <a href={links[key]}>{key 对应的标签 = 占位符本身}</a>
 *
 * 为什么不用 React 节点直接存:数据要能 3 语对照、可序列化、好维护。
 * 内联链接用占位符 + links 映射,避免在字符串里混 JSX。
 *
 * 缺失某 locale 的整页 → 回退 en(渲染器兜底)。
 */

import type { Locale } from '@/lib/i18n'

/** 单个文本块:段落 / 列表 / 子标题 */
export type ContentBlock =
  | string
  | { list: string[] }
  | { heading: string }

/** 一个章节:小标题 + 若干文本块 + 该章节的内联链接映射 */
export interface PageSection {
  heading: string
  blocks: ContentBlock[]
  /** 章节内 {placeholder} → href 映射(可选);占位符本身作为链接锚文本 */
  links?: Record<string, string>
}

/** 一个静态页的完整内容 */
export interface PageContent {
  title: string
  description: string
  sections: PageSection[]
}

/** 3 语完整内容映射 */
export type LocalizedPage = Record<Locale, PageContent>

// ─────────────────────────────────────────────────────────────────────────────
// About 页
// ─────────────────────────────────────────────────────────────────────────────
export const aboutPage: LocalizedPage = {
  en: {
    title: 'About ToolHub',
    description: 'Fast, free, and privacy-friendly tools — built for people who just want to get things done.',
    sections: [
      {
        heading: 'Our Mission',
        blocks: [
          'ToolHub is a collection of simple, focused online tools built to solve everyday problems without getting in your way. We believe a utility should load instantly, do one job well, and respect your time and privacy. No popups begging for your email, no paywalls hiding the useful part, no 12-step onboarding.',
        ],
      },
      {
        heading: 'Privacy by Default',
        blocks: [
          'Most tools here run entirely in your browser. The text you paste, the files you process, and the options you toggle are handled locally instead of being sent to a server-side calculation API.',
          'The site itself may show ads and use analytics to keep the tools free. These services handle site-level data separately, and shareable tool URLs can contain settings. Our {Privacy Policy} explains those data flows and why sensitive values do not belong in a shared link.',
        ],
        links: { 'Privacy Policy': '/privacy/' },
      },
      {
        heading: 'What We Build',
        blocks: [
          'We focus on utilities for developers, writers, and anyone who works in a browser. Each tool is designed around a single, clearly defined task — like converting a blog post title into a clean URL slug — and is accompanied by a guide explaining how to get the most out of it.',
          'Under the hood, the site is a static-exported Next.js + TypeScript app that installs as a PWA: pages are pre-rendered files, and every calculation runs browser-locally. It currently ships more than 350 tools across 17 categories, with the interface available in 3 languages (English, Español, Deutsch).',
          'New tools are added regularly. If there is something you wish existed, {let us know} — reader requests have shaped more than one tool on this site.',
          'Curious how all of this fits together? There is a full {architecture write-up} on the blog.',
        ],
        links: { 'let us know': '/contact/', 'architecture write-up': '/blog/how-i-built-toolhub/' },
      },
      {
        heading: 'Who Is Behind This',
        blocks: [
          'ToolHub is designed, built, and maintained by one independent developer in spare time — a side project born out of frustration with bloated, ad-heavy utility sites, funded by unobtrusive advertising. There is no company behind it and no growth-hack agenda — just a quiet effort to make the web slightly more useful.',
        ],
      },
      {
        heading: 'Get in Touch',
        blocks: [
          'Found a bug? Have an idea? Want a tool that does not exist yet? Head over to our {contact page}. We read every message.',
        ],
        links: { 'contact page': '/contact/' },
      },
    ],
  },

  es: {
    title: 'Acerca de ToolHub',
    description: 'Herramientas rápidas, gratuitas y respetuosas con la privacidad — para quienes solo quieren hacer el trabajo.',
    sections: [
      {
        heading: 'Nuestra misión',
        blocks: [
          'ToolHub es una colección de herramientas online sencillas y enfocadas, pensadas para resolver problemas cotidianos sin estorbar. Creemos que una utilidad debe cargar al instante, hacer bien una sola cosa y respetar tu tiempo y privacidad. Sin ventanas que pidan tu correo, sin muros de pago que escondan lo útil, sin onboarding de 12 pasos.',
        ],
      },
      {
        heading: 'Privacidad por defecto',
        blocks: [
          'La mayoría de las herramientas se ejecutan por completo en tu navegador. El texto, los archivos y las opciones se procesan localmente, sin enviarlos a una API de cálculo remota.',
          'El sitio puede mostrar publicidad y usar analíticas para mantener las herramientas gratuitas. Estos servicios tratan datos del sitio por separado, y las URLs para compartir pueden incluir opciones. Nuestra {Política de Privacidad} explica estos flujos y por qué no debes compartir valores sensibles en un enlace.',
        ],
        links: { 'Política de Privacidad': '/privacy/' },
      },
      {
        heading: 'Qué construimos',
        blocks: [
          'Nos centramos en utilidades para desarrolladores, escritores y cualquiera que trabaje en un navegador. Cada herramienta gira en torno a una única tarea bien definida — como convertir el título de un artículo en un slug URL limpio — y viene con una guía para sacarle el máximo.',
          'Bajo el capó, el sitio es una aplicación Next.js + TypeScript exportada estáticamente e instalable como PWA: las páginas son archivos prerenderizados y cada cálculo corre localmente en el navegador. Hoy reúne más de 350 herramientas en 17 categorías, con la interfaz disponible en 3 idiomas (English, Español, Deutsch).',
          'Añadimos herramientas nuevas con regularidad. Si echas en falta algo, {dínoslo} — las peticiones de los lectores han dado forma a más de una herramienta en este sitio.',
          '¿Curioso por cómo encaja todo? En el blog hay un {repaso completo de la arquitectura}.',
        ],
        links: { 'dínoslo': '/contact/', 'repaso completo de la arquitectura': '/blog/how-i-built-toolhub/' },
      },
      {
        heading: 'Quién está detrás',
        blocks: [
          'ToolHub está diseñado, construido y mantenido por un desarrollador independiente en su tiempo libre — un proyecto paralelo nacido del cansancio con sitios de utilidades inflados y cargados de anuncios, financiado con publicidad discreta. No hay ninguna empresa detrás ni agenda de growth-hack — solo un esfuerzo tranquilo por hacer la web un poco más útil.',
        ],
      },
      {
        heading: 'Contacto',
        blocks: [
          '¿Encontraste un fallo? ¿Tienes una idea? ¿Quieres una herramienta que aún no existe? Pásate por nuestra {página de contacto}. Leemos todos los mensajes.',
        ],
        links: { 'página de contacto': '/contact/' },
      },
    ],
  },
  de: {
    title: 'Über ToolHub',
    description: 'Schnelle, kostenlose und datenschutzfreundliche Werkzeuge — für Menschen, die einfach nur erledigen wollen, was ansteht.',
    sections: [
      {
        heading: 'Unsere Mission',
        blocks: [
          'ToolHub ist eine Sammlung einfacher, fokussierter Online-Werkzeuge, die Alltagsprobleme lösen, ohne im Weg zu stehen. Wir glauben, dass ein Werkzeug sofort laden, eine Sache gut machen und deine Zeit und Privatsphäre respektieren sollte. Keine Pop-ups, die deine E-Mail wollen, keine Paywalls, die das Nützliche verstecken, kein 12-Schritt-Onboarding.',
        ],
      },
      {
        heading: 'Datenschutz by Default',
        blocks: [
          'Die meisten Werkzeuge laufen vollständig in deinem Browser. Text, Dateien und Optionen werden lokal verarbeitet, statt an eine serverseitige Rechen-API gesendet zu werden.',
          'Die Seite kann Werbung zeigen und Analysen nutzen, um die Werkzeuge kostenlos zu halten. Diese Dienste verarbeiten Website-Daten getrennt, und teilbare Werkzeug-URLs können Einstellungen enthalten. Unsere {Datenschutzerklärung} erklärt diese Datenflüsse und warum sensible Werte nicht in einen geteilten Link gehören.',
        ],
        links: { 'Datenschutzerklärung': '/privacy/' },
      },
      {
        heading: 'Was wir bauen',
        blocks: [
          'Wir konzentrieren uns auf Helfer für Entwickler, Schreibende und alle, die im Browser arbeiten. Jedes Werkzeug ist um eine einzige klar definierte Aufgabe herum gebaut — etwa einen Blogtitel in einen sauberen URL-Slug umzuwandeln — und wird von einer Anleitung begleitet, die zeigt, wie du das Meiste herausholst.',
          'Unter der Haube ist die Seite eine statisch exportierte Next.js-+-TypeScript-Anwendung, die sich als PWA installieren lässt: Seiten sind vorgerenderte Dateien, und jede Berechnung läuft lokal im Browser. Aktuell umfasst sie mehr als 350 Werkzeuge in 17 Kategorien, die Oberfläche gibt es in 3 Sprachen (English, Español, Deutsch).',
          'Neue Werkzeuge kommen regelmäßig dazu. Wenn du dir etwas wünschst, das es noch nicht gibt, {sag uns Bescheid} — Leserwünsche haben hier schon mehr als ein Werkzeug geprägt.',
          'Neugierig, wie das alles zusammengebaut ist? Im Blog gibt es eine {vollständige Architektur-Rückschau}.',
        ],
        links: { 'sag uns Bescheid': '/contact/', 'vollständige Architektur-Rückschau': '/blog/how-i-built-toolhub/' },
      },
      {
        heading: 'Wer dahinter steckt',
        blocks: [
          'ToolHub wird von einem einzigen unabhängigen Entwickler in der Freizeit entworfen, gebaut und gepflegt — ein Nebenprojekt aus Frust über aufgeblähte, werbelastige Utility-Seiten, finanziert über dezentrale Werbung. Kein Unternehmen dahinter, keine Growth-Hack-Agenda — nur der leise Versuch, das Web etwas nützlicher zu machen.',
        ],
      },
      {
        heading: 'Kontakt',
        blocks: [
          'Einen Bug gefunden? Eine Idee? Ein Werkzeug gewünscht, das es noch nicht gibt? Schau auf unserer {Kontaktseite} vorbei. Wir lesen jede Nachricht.',
        ],
        links: { 'Kontaktseite': '/contact/' },
      },
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// Contact 页
// ─────────────────────────────────────────────────────────────────────────────
export const contactPage: LocalizedPage = {
  en: {
    title: 'Contact Us',
    description: "Questions, feedback, or a tool you wish existed? We'd love to hear from you.",
    sections: [
      {
        heading: 'Get in Touch',
        blocks: [
          'We read every message and do our best to reply within a few business days. Whether you found a bug, have a feature request, or just want to say hello — you are in the right place.',
        ],
      },
      {
        heading: '',
        blocks: [
          { heading: 'Email' },
          'The most reliable way to reach us. Write to: {contact@axtrivc.com}.',
        ],
        links: { 'contact@axtrivc.com': 'mailto:contact@axtrivc.com' },
      },
      {
        heading: '',
        blocks: [
          { heading: 'What to Include' },
          'To help us help you faster, please include:',
          {
            list: [
              'The tool name and the URL of the page you were on.',
              'A short description of what happened versus what you expected.',
              'Your browser and device (e.g. Chrome on Windows, Safari on iPhone).',
              'Any text or input that triggered the issue, if relevant.',
            ],
          },
        ],
      },
      {
        heading: '',
        blocks: [
          { heading: 'Tool Requests' },
          'We build new tools based on what readers actually need. If there is a utility you keep searching for and never finding a good version of, tell us about it. Describe the job you are trying to do, and we will consider it for a future release.',
        ],
      },
      {
        heading: '',
        blocks: [
          { heading: 'Business & Partnerships' },
          'For advertising, sponsorship, or partnership inquiries, please use the same email address with the subject line "Partnership."',
        ],
      },
      {
        heading: 'Response Time',
        blocks: [
          'ToolHub is maintained by one independent developer. Replies typically take 1–3 business days. Thank you for your patience.',
        ],
      },
    ],
  },

  es: {
    title: 'Contacto',
    description: '¿Preguntas, comentarios o una herramienta que te gustaría que existiera? Nos encantaría leerte.',
    sections: [
      {
        heading: 'Ponte en contacto',
        blocks: [
          'Leemos todos los mensajes e intentamos responder en unos días laborables. Ya sea que encontraste un fallo, tienes una sugerencia o solo quieres saludar — estás en el lugar adecuado.',
        ],
      },
      {
        heading: '',
        blocks: [
          { heading: 'Correo electrónico' },
          'La forma más fiable de contactarnos. Escribe a: {contact@axtrivc.com}.',
        ],
        links: { 'contact@axtrivc.com': 'mailto:contact@axtrivc.com' },
      },
      {
        heading: '',
        blocks: [
          { heading: 'Qué incluir' },
          'Para que te ayudemos más rápido, procura incluir:',
          {
            list: [
              'El nombre de la herramienta y la URL de la página donde estabas.',
              'Una breve descripción de qué ocurrió frente a lo que esperabas.',
              'Tu navegador y dispositivo (p. ej. Chrome en Windows, Safari en iPhone).',
              'El texto o la entrada que provocó el problema, si es relevante.',
            ],
          },
        ],
      },
      {
        heading: '',
        blocks: [
          { heading: 'Peticiones de herramientas' },
          'Creamos herramientas según lo que los lectores necesitan de verdad. Si buscas una y no encuentras una buena versión, cuéntanoslo. Describe la tarea que intentas hacer y lo consideraremos para una próxima versión.',
        ],
      },
      {
        heading: '',
        blocks: [
          { heading: 'Negocios y colaboraciones' },
          'Para consultas de publicidad, patrocinio o colaboración, usa el mismo correo con el asunto "Partnership".',
        ],
      },
      {
        heading: 'Tiempo de respuesta',
        blocks: [
          'ToolHub lo mantiene un desarrollador independiente. Las respuestas suelen tardar 1–3 días laborables. Gracias por tu paciencia.',
        ],
      },
    ],
  },
  de: {
    title: 'Kontakt',
    description: 'Fragen, Feedback oder ein Werkzeug, das du dir wünschst? Wir freuen uns über deine Nachricht.',
    sections: [
      {
        heading: 'Melde dich',
        blocks: [
          'Wir lesen jede Nachricht und antworten meist innerhalb weniger Werktage. Egal ob du einen Bug gefunden hast, eine Funktion vorschlagen willst oder einfach Hallo sagen möchtest — du bist hier richtig.',
        ],
      },
      {
        heading: '',
        blocks: [
          { heading: 'E-Mail' },
          'Der zuverlässigste Weg, uns zu erreichen. Schreib an: {contact@axtrivc.com}.',
        ],
        links: { 'contact@axtrivc.com': 'mailto:contact@axtrivc.com' },
      },
      {
        heading: '',
        blocks: [
          { heading: 'Was du beifügen solltest' },
          'Damit wir dir schneller helfen können, bitte gib an:',
          {
            list: [
              'Den Namen des Werkzeugs und die URL der Seite, auf der du warst.',
              'Eine kurze Beschreibung dessen, was passiert ist, und was du erwartet hast.',
              'Deinen Browser und dein Gerät (z. B. Chrome unter Windows, Safari am iPhone).',
              'Den Text oder die Eingabe, die das Problem ausgelöst hat, falls relevant.',
            ],
          },
        ],
      },
      {
        heading: '',
        blocks: [
          { heading: 'Werkzeugwünsche' },
          'Wir bauen neue Werkzeuge nach dem, was Leser wirklich brauchen. Wenn du ein Utility suchst und nie eine gute Version findest, sag uns Bescheid. Beschreib die Aufgabe, die du erledigen willst — wir nehmen es für eine künftige Version in Betracht.',
        ],
      },
      {
        heading: '',
        blocks: [
          { heading: 'Business & Partnerschaften' },
          'Für Werbe-, Sponsorings- oder Kooperationsanfragen nutze dieselbe Adresse mit dem Betreff „Partnership“.',
        ],
      },
      {
        heading: 'Reaktionszeit',
        blocks: [
          'ToolHub wird von einem unabhängigen Entwickler gepflegt. Antworten dauern in der Regel 1–3 Werktage. Danke für deine Geduld.',
        ],
      },
    ],
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// Contact 表单
// ─────────────────────────────────────────────────────────────────────────────
export const CONTACT_TOPICS = ['bug', 'tool-request', 'feedback', 'business', 'other'] as const
export type ContactTopic = (typeof CONTACT_TOPICS)[number]

export interface ContactFormCopy {
  heading: string
  intro: string
  name: string
  optional: string
  namePlaceholder: string
  email: string
  emailPlaceholder: string
  topic: string
  topicPlaceholder: string
  topics: Record<ContactTopic, string>
  toolUrl: string
  toolUrlPlaceholder: string
  message: string
  messagePlaceholder: string
  website: string
  submit: string
  sending: string
  success: string
  error: string
  rateLimited: string
  verificationRequired: string
  verificationUnavailable: string
  mailto: string
  mailtoSubject: string
  privacyPrefix: string
  privacyLink: string
}

export const contactFormCopy: Record<Locale, ContactFormCopy> = {
  en: {
    heading: 'Send a Message',
    intro: 'Share the details below. Your email is used only as the reply address for this message.',
    name: 'Name',
    optional: 'optional',
    namePlaceholder: 'How should we address you?',
    email: 'Email',
    emailPlaceholder: 'you@example.com',
    topic: 'Topic',
    topicPlaceholder: 'Choose a topic',
    topics: {
      bug: 'Bug report',
      'tool-request': 'New tool request',
      feedback: 'General feedback',
      business: 'Business or partnership',
      other: 'Other',
    },
    toolUrl: 'Tool URL',
    toolUrlPlaceholder: 'https://toolhub.axtrivc.com/tools/…',
    message: 'Message',
    messagePlaceholder: 'What happened, what did you expect, or what would you like us to build?',
    website: 'Leave this field empty',
    submit: 'Send feedback',
    sending: 'Sending…',
    success: 'Thanks — your message has been sent.',
    error: 'Your message could not be sent. Your entries are still here; please try again or use email instead.',
    rateLimited: 'Too many messages were sent from this network. Please try again in the next hour or use email instead.',
    verificationRequired: 'Please complete the security verification before sending.',
    verificationUnavailable: 'Security verification is unavailable. Please use email instead.',
    mailto: 'Use your email app instead',
    mailtoSubject: 'ToolHub feedback',
    privacyPrefix: 'This form uses Cloudflare Turnstile for abuse prevention. Read how contact data is handled in our',
    privacyLink: 'Privacy Policy',
  },
  es: {
    heading: 'Envíanos un mensaje',
    intro: 'Comparte los detalles a continuación. Tu correo solo se usa como dirección de respuesta para este mensaje.',
    name: 'Nombre',
    optional: 'opcional',
    namePlaceholder: '¿Cómo podemos llamarte?',
    email: 'Correo electrónico',
    emailPlaceholder: 'tu@ejemplo.com',
    topic: 'Tema',
    topicPlaceholder: 'Elige un tema',
    topics: {
      bug: 'Informe de un fallo',
      'tool-request': 'Petición de herramienta',
      feedback: 'Comentarios generales',
      business: 'Negocios o colaboración',
      other: 'Otro',
    },
    toolUrl: 'URL de la herramienta',
    toolUrlPlaceholder: 'https://toolhub.axtrivc.com/tools/…',
    message: 'Mensaje',
    messagePlaceholder: '¿Qué ocurrió, qué esperabas o qué te gustaría que creáramos?',
    website: 'Deja este campo vacío',
    submit: 'Enviar comentarios',
    sending: 'Enviando…',
    success: 'Gracias. Tu mensaje se ha enviado.',
    error: 'No se pudo enviar el mensaje. Tus datos siguen aquí; inténtalo de nuevo o usa el correo.',
    rateLimited: 'Se han enviado demasiados mensajes desde esta red. Inténtalo en la próxima hora o usa el correo.',
    verificationRequired: 'Completa la verificación de seguridad antes de enviar.',
    verificationUnavailable: 'La verificación de seguridad no está disponible. Usa el correo, por favor.',
    mailto: 'Usar tu aplicación de correo',
    mailtoSubject: 'Comentarios sobre ToolHub',
    privacyPrefix: 'Este formulario usa Cloudflare Turnstile para evitar abusos. Consulta cómo se tratan los datos de contacto en nuestra',
    privacyLink: 'Política de Privacidad',
  },
  de: {
    heading: 'Nachricht senden',
    intro: 'Teile uns die Details unten mit. Deine E-Mail-Adresse dient nur als Antwortadresse für diese Nachricht.',
    name: 'Name',
    optional: 'optional',
    namePlaceholder: 'Wie dürfen wir dich ansprechen?',
    email: 'E-Mail-Adresse',
    emailPlaceholder: 'du@beispiel.de',
    topic: 'Thema',
    topicPlaceholder: 'Wähle ein Thema',
    topics: {
      bug: 'Fehlerbericht',
      'tool-request': 'Neues Werkzeug vorschlagen',
      feedback: 'Allgemeines Feedback',
      business: 'Business oder Partnerschaft',
      other: 'Sonstiges',
    },
    toolUrl: 'Werkzeug-URL',
    toolUrlPlaceholder: 'https://toolhub.axtrivc.com/tools/…',
    message: 'Nachricht',
    messagePlaceholder: 'Was ist passiert, was hättest du erwartet oder was sollen wir entwickeln?',
    website: 'Dieses Feld bitte leer lassen',
    submit: 'Feedback senden',
    sending: 'Wird gesendet…',
    success: 'Danke — deine Nachricht wurde gesendet.',
    error: 'Die Nachricht konnte nicht gesendet werden. Deine Eingaben bleiben erhalten; versuche es erneut oder nutze E-Mail.',
    rateLimited: 'Aus diesem Netzwerk wurden zu viele Nachrichten gesendet. Versuche es in der nächsten Stunde erneut oder nutze E-Mail.',
    verificationRequired: 'Bitte schließe vor dem Senden die Sicherheitsprüfung ab.',
    verificationUnavailable: 'Die Sicherheitsprüfung ist nicht verfügbar. Bitte nutze stattdessen E-Mail.',
    mailto: 'Stattdessen E-Mail-Programm verwenden',
    mailtoSubject: 'ToolHub-Feedback',
    privacyPrefix: 'Dieses Formular nutzt Cloudflare Turnstile zum Schutz vor Missbrauch. Wie Kontaktdaten verarbeitet werden, steht in unserer',
    privacyLink: 'Datenschutzerklärung',
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// Privacy 页
// ─────────────────────────────────────────────────────────────────────────────
export { privacyPage } from './privacy-page'

// ─────────────────────────────────────────────────────────────────────────────
// Terms 页
// ─────────────────────────────────────────────────────────────────────────────
export const termsPage: LocalizedPage = {
  en: {
    title: 'Terms of Service',
    description: 'Last updated: January 2026',
    sections: [
      {
        heading: '',
        blocks: [
          'Welcome to ToolHub. These Terms of Service ("Terms") govern your access to and use of our website and tools (the "Service"). By using the Service, you agree to these Terms. If you do not agree, please do not use the Service.',
        ],
      },
      {
        heading: '1. Using Our Tools',
        blocks: [
          'We grant you a personal, non-exclusive, non-transferable license to use the Service for lawful purposes. You may use the tools for both personal and commercial work — for example, generating slugs for your company blog is fine.',
          'You agree not to:',
          {
            list: [
              'Use the Service for any unlawful activity or in violation of any applicable law.',
              'Attempt to disrupt, overload, or gain unauthorized access to the Service.',
              'Use automated scripts to abuse the Service or to attempt to disable it.',
              'Reproduce or resell the Service as your own product.',
            ],
          },
        ],
      },
      {
        heading: '2. Your Content',
        blocks: [
          'Because our tools process input locally in your browser, you retain all rights to anything you enter. We do not store, copy, or claim any ownership over your input.',
        ],
      },
      {
        heading: '3. Intellectual Property',
        blocks: [
          'The Service — including its design, text, and code — is owned by ToolHub and protected by intellectual property laws. The output produced by a tool from your input belongs to you.',
        ],
      },
      {
        heading: '4. Disclaimers',
        blocks: [
          'The Service is provided "as is" and "as available," without warranties of any kind, express or implied. We do not guarantee that the tools will be error-free, uninterrupted, or produce results suitable for every purpose. You use the output at your own discretion.',
        ],
      },
      {
        heading: '5. Limitation of Liability',
        blocks: [
          'To the maximum extent permitted by law, ToolHub shall not be liable for any indirect, incidental, or consequential damages arising from your use of, or inability to use, the Service. Because the Service is provided free of charge, our total liability for any claim is limited to the amounts you have paid us, which is zero.',
        ],
      },
      {
        heading: '6. Advertisements',
        blocks: [
          'The Service is supported by advertising. Third-party ad networks may serve ads and use cookies as described in our {Privacy Policy}. We are not responsible for the content of third-party advertisements.',
        ],
        links: { 'Privacy Policy': '/privacy/' },
      },
      {
        heading: '7. Third-Party Links',
        blocks: [
          'The Service may contain links to third-party websites. We are not responsible for the content, policies, or practices of any third-party sites and assume no liability for them.',
        ],
      },
      {
        heading: '8. Changes to the Service and Terms',
        blocks: [
          'We may modify or discontinue the Service, or update these Terms, at any time. When Terms change, we will update the "Last updated" date above. Continued use of the Service after changes take effect constitutes acceptance of the new Terms.',
        ],
      },
      {
        heading: '9. Governing Law',
        blocks: [
          'These Terms are governed by the laws of the jurisdiction in which ToolHub operates, without regard to conflict-of-law principles.',
        ],
      },
      {
        heading: '10. Contact',
        blocks: [
          'Questions about these Terms? Please {get in touch}.',
        ],
        links: { 'get in touch': '/contact/' },
      },
    ],
  },

  es: {
    title: 'Términos del Servicio',
    description: 'Última actualización: enero de 2026',
    sections: [
      {
        heading: '',
        blocks: [
          'Bienvenido a ToolHub. Estos Términos del Servicio ("Términos") rigen tu acceso y uso de nuestro sitio web y herramientas (el "Servicio"). Al usar el Servicio, aceptas estos Términos. Si no estás de acuerdo, por favor no uses el Servicio.',
        ],
      },
      {
        heading: '1. Uso de nuestras herramientas',
        blocks: [
          'Te concedemos una licencia personal, no exclusiva e intransferible para usar el Servicio con fines lícitos. Puedes usar las herramientas tanto para trabajo personal como comercial — por ejemplo, generar slugs para el blog de tu empresa está permitido.',
          'Te comprometes a no:',
          {
            list: [
              'Usar el Servicio para actividades ilícitas o en violación de cualquier ley aplicable.',
              'Intentar interrumpir, sobrecargar o acceder sin autorización al Servicio.',
              'Usar scripts automatizados para abusar del Servicio o intentar desactivarlo.',
              'Reproducir o revender el Servicio como producto propio.',
            ],
          },
        ],
      },
      {
        heading: '2. Tu contenido',
        blocks: [
          'Como nuestras herramientas procesan la entrada localmente en tu navegador, conservas todos los derechos sobre lo que introduzcas. No almacenamos, copiamos ni reclamamos propiedad alguna sobre tu entrada.',
        ],
      },
      {
        heading: '3. Propiedad intelectual',
        blocks: [
          'El Servicio — incluido su diseño, texto y código — es propiedad de ToolHub y está protegido por las leyes de propiedad intelectual. La salida producida por una herramienta a partir de tu entrada te pertenece.',
        ],
      },
      {
        heading: '4. Avisos legales',
        blocks: [
          'El Servicio se ofrece "tal cual" y "según disponibilidad", sin garantías de ningún tipo, expresas o implícitas. No garantizamos que las herramientas estén libres de errores, sin interrupciones o que produzcan resultados adecuados para todo fin. Usas la salida bajo tu propio criterio.',
        ],
      },
      {
        heading: '5. Limitación de responsabilidad',
        blocks: [
          'En la medida máxima permitida por la ley, ToolHub no será responsable de ningún daño indirecto, incidental o consecuente derivado del uso o la imposibilidad de uso del Servicio. Dado que el Servicio es gratuito, nuestra responsabilidad total por cualquier reclamación se limita a las cantidades que nos hayas pagado, que son cero.',
        ],
      },
      {
        heading: '6. Anuncios',
        blocks: [
          'El Servicio se financia con publicidad. Las redes publicitarias externas pueden mostrar anuncios y usar cookies como se describe en nuestra {Política de Privacidad}. No somos responsables del contenido de los anuncios de terceros.',
        ],
        links: { 'Política de Privacidad': '/privacy/' },
      },
      {
        heading: '7. Enlaces a terceros',
        blocks: [
          'El Servicio puede contener enlaces a sitios de terceros. No nos responsabilizamos del contenido, las políticas o las prácticas de sitios de terceros y no asumimos responsabilidad alguna por ellos.',
        ],
      },
      {
        heading: '8. Cambios al Servicio y a los Términos',
        blocks: [
          'Podemos modificar o discontinuar el Servicio, o actualizar estos Términos, en cualquier momento. Cuando cambien los Términos, actualizaremos la fecha de "Última actualización" arriba. El uso continuado del Servicio tras los cambios constituye la aceptación de los nuevos Términos.',
        ],
      },
      {
        heading: '9. Ley aplicable',
        blocks: [
          'Estos Términos se rigen por las leyes de la jurisdicción en la que opera ToolHub, sin tener en cuenta los principios de conflicto de leyes.',
        ],
      },
      {
        heading: '10. Contacto',
        blocks: [
          '¿Preguntas sobre estos Términos? {Escríbenos}.',
        ],
        links: { 'Escríbenos': '/contact/' },
      },
    ],
  },
  de: {
    title: 'Nutzungsbedingungen',
    description: 'Zuletzt aktualisiert: Januar 2026',
    sections: [
      {
        heading: '',
        blocks: [
          'Willkommen bei ToolHub. Diese Nutzungsbedingungen („Bedingungen“) regeln deinen Zugang zu und die Nutzung unserer Website und Werkzeuge (der „Dienst“). Mit der Nutzung des Dienstes stimmst du diesen Bedingungen zu. Wenn du nicht einverstanden bist, nutze den Dienst bitte nicht.',
        ],
      },
      {
        heading: '1. Nutzung unserer Werkzeuge',
        blocks: [
          'Wir gewähren dir eine persönliche, nicht-exklusive, nicht-übertragbare Lizenz zur Nutzung des Dienstes für rechtmäßige Zwecke. Du darfst die Werkzeuge für private und kommerzielle Arbeit nutzen — beispielsweise Slugs für den Firmenblog zu generieren ist in Ordnung.',
          'Du stimmst zu, Folgendes zu unterlassen:',
          {
            list: [
              'Den Dienst für rechtswidrige Aktivitäten oder unter Verstoß gegen anwendbares Recht nutzen.',
              'Versuchen, den Dienst zu stören, zu überlasten oder unbefugt darauf zuzugreifen.',
              'Automatisierte Skripte verwenden, um den Dienst zu missbrauchen oder zu deaktivieren.',
              'Den Dienst als eigenes Produkt reproduzieren oder weiterverkaufen.',
            ],
          },
        ],
      },
      {
        heading: '2. Deine Inhalte',
        blocks: [
          'Da unsere Werkzeuge die Eingabe lokal in deinem Browser verarbeiten, behältst du alle Rechte an dem, was du eingibst. Wir speichern, kopieren oder beanspruchen kein Eigentum an deiner Eingabe.',
        ],
      },
      {
        heading: '3. Geistiges Eigentum',
        blocks: [
          'Der Dienst — einschließlich Design, Text und Code — ist Eigentum von ToolHub und durch Gesetze zum geistigen Eigentum geschützt. Die Ausgabe, die ein Werkzeug aus deiner Eingabe erzeugt, gehört dir.',
        ],
      },
      {
        heading: '4. Haftungsausschluss',
        blocks: [
          'Der Dienst wird „wie besehen“ und „wie verfügbar“ ohne jegliche Gewährleistung, ausdrücklich oder stillschweigend, bereitgestellt. Wir garantieren nicht, dass die Werkzeuge fehlerfrei, unterbrechungsfrei oder für jeden Zweck geeignet sind. Du verwendest die Ausgabe auf eigenes Ermessen.',
        ],
      },
      {
        heading: '5. Haftungsbeschränkung',
        blocks: [
          'Soweit gesetzlich zulässig, haftet ToolHub nicht für indirekte, beiläufige oder Folgeschäden, die aus deiner Nutzung oder Nicht-Nutzung des Dienstes entstehen. Da der Dienst kostenlos ist, ist unsere Gesamthaftung für beliebige Ansprüche auf die Beträge begrenzt, die du uns gezahlt hast — also null.',
        ],
      },
      {
        heading: '6. Werbung',
        blocks: [
          'Der Dienst wird durch Werbung finanziert. Drittanbieter-Werbenetzwerke können Anzeigen schalten und Cookies verwenden, wie in unserer {Datenschutzerklärung} beschrieben. Für den Inhalt von Drittanbieter-Werbung sind wir nicht verantwortlich.',
        ],
        links: { 'Datenschutzerklärung': '/privacy/' },
      },
      {
        heading: '7. Links zu Drittanbietern',
        blocks: [
          'Der Dienst kann Links zu Drittanbieter-Websites enthalten. Wir sind nicht verantwortlich für Inhalt, Richtlinien oder Praktiken Dritter und übernehmen dafür keine Haftung.',
        ],
      },
      {
        heading: '8. Änderungen am Dienst und an den Bedingungen',
        blocks: [
          'Wir können den Dienst jederzeit ändern oder einstellen oder diese Bedingungen aktualisieren. Wenn sich die Bedingungen ändern, aktualisieren wir das Datum „Zuletzt aktualisiert“ oben. Fortgesetzte Nutzung des Dienstes nach Inkrafttreten der Änderungen gilt als Zustimmung zu den neuen Bedingungen.',
        ],
      },
      {
        heading: '9. Anwendbares Recht',
        blocks: [
          'Diese Bedingungen unterliegen den Gesetzen der Rechtsordnung, in der ToolHub tätig ist, ohne Kollisionsnormen.',
        ],
      },
      {
        heading: '10. Kontakt',
        blocks: [
          'Fragen zu diesen Bedingungen? {Melde dich bei uns}.',
        ],
        links: { 'Melde dich bei uns': '/contact/' },
      },
    ],
  },
}
