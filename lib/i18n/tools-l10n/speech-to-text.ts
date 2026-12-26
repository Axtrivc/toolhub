/**
 * speech-to-text 本地化 bundle —— es / de(2026-11 语音/PDF 批次)
 * 覆盖: ui + useCases + faqs。formula 不适用(无计算公式)。
 */
import type { ToolL10n } from '../tool-l10n'

export const speechToTextL10n: ToolL10n = {

  es: {
    useCases: [
      'Dictar correos, notas o mensajes largos sin teclear, con el texto apareciendo mientras hablas',
      'Transcribir reuniones o clases en tiempo real y corregir sobre la marcha el resultado editable',
      'Redactar borradores en inglés, español o alemán y cambiar el idioma entre sesiones',
      'Capturar ideas manos libres mientras conduces o cocinas y descargar la transcripción como .txt',
    ],
    faqs: [
      {
        q: '¿Cómo funciona el reconocimiento de voz?',
        a: 'Con la Web Speech API nativa del navegador: el audio se procesa en una sesión de dictado continua y el texto aparece palabra a palabra. No hay que instalar nada; solo hace falta un navegador compatible y permiso de micrófono.',
      },
      {
        q: '¿A dónde va mi audio?',
        a: 'El navegador (por ejemplo Chrome) envía el audio al servicio de reconocimiento del fabricante para convertirlo en texto. ToolHub no recibe, no guarda y no ve tu audio: la página solo muestra el texto que devuelve el navegador.',
      },
      {
        q: '¿Puedo corregir el texto mientras hablo?',
        a: 'Sí. El área de transcripción es un campo editable: lo provisional se muestra en gris y cada frase confirmada cae al texto editable, donde puedes retocarla en cualquier momento sin detener el dictado.',
      },
      {
        q: '¿Por qué se detiene solo a veces?',
        a: 'El navegador puede finalizar una sesión tras una pausa larga. Pulsa Continuar para seguir dictando en la misma transcripción.',
      },
    ],
    ui: {
      'charStats': '≈ {c} caracteres · {w} palabras',
      'clearButton': 'Limpiar',
      'copyButton': 'Copiar',
      'copied': 'Transcripción copiada.',
      'copyFailed': 'No se pudo copiar la transcripción. Selecciona y copia el texto manualmente.',
      'downloadTxt': 'Descargar .txt',
      'errGeneric': 'Error de reconocimiento: {e}',
      'errNetwork': 'No se pudo contactar con el servicio de voz. Revisa tu conexión y vuelve a intentarlo.',
      'errNoMic': 'No se ha encontrado ningún micrófono. Conecta uno y vuelve a intentarlo.',
      'errPermission': 'Acceso al micrófono denegado. Permite el micrófono en la barra de direcciones del navegador y vuelve a intentarlo.',
      'errService': 'El navegador bloqueó el servicio de reconocimiento de voz. Revisa su configuración o prueba con otro navegador.',
      'errStart': 'No se pudo iniciar el reconocimiento de voz. Vuelve a intentarlo.',
      'interimLabel': 'Escuchando…',
      'interimIdleLabel': 'Vista previa (sin escuchar)',
      'interimPausedLabel': 'En pausa — texto provisional',
      'copiedShort': 'Copiado',
      'languageLabel': 'Idioma de reconocimiento',
      'langEn': 'Inglés',
      'langEs': 'Español',
      'langDe': 'Alemán',
      'note': '🎙️ El reconocimiento usa la Web Speech API del navegador: Chrome y similares envían el audio al servicio de voz del fabricante para transcribirlo, por lo que necesitas conexión. ToolHub no recibe ni almacena audio, y el texto final queda solo en tu navegador: edítalo, cópialo o descárgalo como .txt. En Firefox el dictado en vivo aún no está disponible.',
      'pauseButton': 'Pausar',
      'resumeButton': 'Continuar',
      'startButton': 'Empezar a dictar',
      'statusIdle': 'Listo',
      'statusFinishing': 'Terminando la frase actual…',
      'statusListening': 'Escuchando — habla ahora',
      'statusPaused': 'En pausa — pulsa Continuar para seguir',
      'stopButton': 'Detener',
      'transcriptLabel': 'Transcripción (editable)',
      'unsupported': 'El reconocimiento de voz no está disponible en este navegador. Prueba una versión reciente de Chrome o Edge para ordenador.',
    },
  },
  de: {
    useCases: [
      'E-Mails, Notizen oder lange Nachrichten diktieren, ohne zu tippen — der Text erscheint beim Sprechen',
      'Meetings oder Vorlesungen in Echtzeit transkribieren und das bearbeitbare Ergebnis sofort korrigieren',
      'Entwürfe auf Englisch, Spanisch oder Deutsch diktieren und die Sprache zwischen Sitzungen wechseln',
      'Ideen freihändig festhalten — beim Fahren oder Kochen — und die Transkription als .txt herunterladen',
    ],
    faqs: [
      {
        q: 'Wie funktioniert die Spracherkennung?',
        a: 'Über die native Web Speech API des Browsers: Das Audio läuft in einer durchgehenden Diktat-Sitzung, und der Text erscheint Wort für Wort. Nichts zu installieren — nur ein kompatibler Browser und Mikrofonzugriff nötig.',
      },
      {
        q: 'Wohin geht mein Audio?',
        a: 'Der Browser (etwa Chrome) sendet das Audio an den Sprachdienst des Herstellers, um es in Text umzuwandeln. ToolHub empfängt, speichert oder sieht dein Audio nicht: Die Seite zeigt nur den Text, den der Browser zurückgibt.',
      },
      {
        q: 'Kann ich den Text beim Sprechen korrigieren?',
        a: 'Ja. Der Transkriptionsbereich ist editierbar: Vorläufiges erscheint grau, jede bestätigte Phrase landet im bearbeitbaren Text — dort kannst du jederzeit feilen, ohne das Diktat zu stoppen.',
      },
      {
        q: 'Warum bricht das Diktat manchmal ab?',
        a: 'Nach einer längeren Pause kann der Browser die Sitzung beenden. Wähle Weiter, um dieselbe Transkription fortzusetzen.',
      },
    ],
    ui: {
      'charStats': '≈ {c} Zeichen · {w} Wörter',
      'clearButton': 'Leeren',
      'copyButton': 'Kopieren',
      'copied': 'Transkription kopiert.',
      'copyFailed': 'Die Transkription konnte nicht kopiert werden. Markiere und kopiere den Text manuell.',
      'downloadTxt': '.txt herunterladen',
      'errGeneric': 'Erkennungsfehler: {e}',
      'errNetwork': 'Der Sprachdienst ist nicht erreichbar. Prüfe deine Verbindung und versuche es erneut.',
      'errNoMic': 'Kein Mikrofon gefunden. Schließe eines an und versuche es erneut.',
      'errPermission': 'Mikrofonzugriff verweigert. Erlaube das Mikrofon in der Adressleiste des Browsers und versuche es erneut.',
      'errService': 'Der Browser hat den Spracherkennungsdienst blockiert. Prüfe die Browsereinstellungen oder versuche es mit einem anderen Browser.',
      'errStart': 'Die Spracherkennung konnte nicht gestartet werden. Versuche es erneut.',
      'interimLabel': 'Ich höre zu…',
      'interimIdleLabel': 'Vorschau (nicht aktiv)',
      'interimPausedLabel': 'Pausiert — Zwischentext',
      'copiedShort': 'Kopiert',
      'languageLabel': 'Erkennungssprache',
      'langEn': 'Englisch',
      'langEs': 'Spanisch',
      'langDe': 'Deutsch',
      'note': '🎙️ Die Erkennung nutzt die Web Speech API des Browsers: Chrome & Co. senden das Audio zum Sprachdienst des Herstellers, du brauchst also eine Verbindung. ToolHub empfängt und speichert kein Audio; der fertige Text bleibt allein in deinem Browser — bearbeite, kopiere oder lade ihn als .txt herunter. In Firefox ist Live-Diktat noch nicht verfügbar.',
      'pauseButton': 'Pause',
      'resumeButton': 'Weiter',
      'startButton': 'Diktat starten',
      'statusIdle': 'Bereit',
      'statusFinishing': 'Der aktuelle Satz wird abgeschlossen…',
      'statusListening': 'Ich höre zu — sprich jetzt',
      'statusPaused': 'Pausiert — tippe Weiter, um fortzufahren',
      'stopButton': 'Stoppen',
      'transcriptLabel': 'Transkription (bearbeitbar)',
      'unsupported': 'Die Spracherkennung ist in diesem Browser nicht verfügbar. Versuche es mit einer aktuellen Desktop-Version von Chrome oder Edge.',
    },
  },
}
