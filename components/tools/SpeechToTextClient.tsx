'use client'

import { useEffect, useRef, useState } from "react"
import { useApp } from "@/components/providers/AppProviders"
import { tui } from "@/lib/i18n/tool-l10n-accessors/tools/speechPdfTools"
import { fmt, downloadBlob, inputStyle } from './speechPdfTools.shared'

// ─────────── Speech to Text ───────────

// Web Speech API 最小类型(DOM lib 不含该接口,按需声明)
type SRAlternative = { transcript: string };

type SRResult = { isFinal: boolean; length: number; [index: number]: SRAlternative };

type SRResultList = { length: number; [index: number]: SRResult };

type SREvent = { resultIndex: number; results: SRResultList };

type SRErrorEvent = { error: string };

type SRLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((event: SREvent) => void) | null;
  onerror: ((event: SRErrorEvent) => void) | null;
  onend: (() => void) | null;
};

type SRCtor = new () => SRLike;

function getSpeechCtor(): SRCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const SPEECH_LANGS = ["en-US", "es-ES", "de-DE"] as const;

export function SpeechToTextClient() {
  const { locale } = useApp();
  const L = (key: string, fb: string) => tui("speech-to-text", locale, key, fb);

  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [paused, setPaused] = useState(false);
  const [interim, setInterim] = useState("");
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const [lang, setLang] = useState<string>("en-US");

  const recRef = useRef<SRLike | null>(null);
  const finalRef = useRef("");
  const manualStopRef = useRef(false);

  useEffect(() => {
    setSupported(getSpeechCtor() !== null);
  }, []);

  const ensureRec = (): SRLike | null => {
    if (recRef.current) return recRef.current;
    const Ctor = getSpeechCtor();
    if (!Ctor) return null;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let finals = "";
      let interimText = "";
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (!res) continue;
        const alt = res[0];
        if (!alt) continue;
        if (res.isFinal) finals += alt.transcript;
        else interimText += alt.transcript;
      }
      // finals 是本会话全部已确认文本;与上次快照对比,只把增量落进可编辑区
      const prev = finalRef.current;
      if (finals !== prev) {
        const added = finals.startsWith(prev) ? finals.slice(prev.length) : finals;
        finalRef.current = finals;
        const piece = added.trim();
        if (piece) setTranscript((t) => (t ? t + " " : "") + piece);
      }
      setInterim(interimText);
    };
    rec.onerror = (event) => {
      const code = event.error;
      if (code === "no-speech" || code === "aborted") return;
      if (code === "not-allowed" || code === "service-not-allowed") {
        setError(L("errPermission", "Microphone access denied. Allow the microphone in the browser address bar and try again."));
      } else if (code === "audio-capture") {
        setError(L("errNoMic", "No microphone found. Connect one and try again."));
      } else if (code === "network") {
        setError(L("errNetwork", "Could not reach the speech service. Check your connection and try again."));
      } else {
        setError(fmt(L("errGeneric", "Recognition error: {e}"), { e: code }));
      }
    };
    rec.onend = () => {
      setListening(false);
      setInterim("");
      // 服务自动断开时落到「已暂停」态,提示用户按继续;手动停止则回到空闲态
      setPaused(!manualStopRef.current);
      manualStopRef.current = false;
    };
    recRef.current = rec;
    return rec;
  };

  const startSession = () => {
    const rec = ensureRec();
    if (!rec) return;
    rec.lang = lang;
    finalRef.current = "";
    manualStopRef.current = false;
    setError("");
    try {
      rec.start();
      setListening(true);
      setPaused(false);
    } catch {
      // 上一会话尚未完全结束时 start 会抛 InvalidStateError,忽略即可
    }
  };

  const handleStart = () => {
    setTranscript("");
    setInterim("");
    startSession();
  };

  const handlePause = () => {
    recRef.current?.stop();
    setListening(false);
    setPaused(true);
  };

  const handleResume = () => {
    startSession();
  };

  const handleStop = () => {
    manualStopRef.current = true;
    recRef.current?.stop();
    recRef.current = null;
    setListening(false);
    setPaused(false);
    setInterim("");
  };

  const handleLangChange = (value: string) => {
    setLang(value);
    if (recRef.current) recRef.current.lang = value;
  };

  const words = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;

  const copyTranscript = async () => {
    try {
      await navigator.clipboard.writeText(transcript);
    } catch {
      // 剪贴板不可用(非安全上下文等)时静默失败,用户仍可手动选中复制
    }
  };

  const downloadTxt = () => {
    if (!transcript) return;
    downloadBlob(new Blob([transcript], { type: "text/plain;charset=utf-8" }), "transcript.txt");
  };

  if (!supported) {
    return (
      <div className="space-y-6">
        <p className="rounded-lg border p-4 text-sm" style={inputStyle}>
          {L("unsupported", "Your browser does not offer speech recognition. Live dictation works in Chrome, Edge and Safari; it is not yet available in Firefox.")}
        </p>
      </div>
    );
  }

  const status = listening
    ? L("statusListening", "Listening — speak now")
    : paused
      ? L("statusPaused", "Paused — press Resume to continue")
      : L("statusIdle", "Ready");

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="stt-lang" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          {L("languageLabel", "Recognition language")}
        </label>
        <select
          id="stt-lang"
          value={lang}
          onChange={(e) => handleLangChange(e.target.value)}
          className="w-full rounded-lg border p-2.5 shadow-sm outline-none"
          style={inputStyle}
        >
          {SPEECH_LANGS.map((code) => (
            <option key={code} value={code}>{code}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className={"mr-2 inline-flex items-center gap-2 text-sm " + (listening ? "font-medium" : "")} style={{ color: "rgb(var(--text-muted))" }}>
          <span className={"inline-block h-2.5 w-2.5 rounded-full " + (listening ? "animate-pulse bg-red-500" : paused ? "bg-amber-500" : "bg-slate-400")}></span>
          {status}
        </span>
        {!listening && !paused && (
          <button type="button" className="btn btn-primary text-sm" onClick={handleStart}>{L("startButton", "Start dictating")}</button>
        )}
        {listening && (
          <button type="button" className="btn btn-secondary text-sm" onClick={handlePause}>{L("pauseButton", "Pause")}</button>
        )}
        {paused && (
          <button type="button" className="btn btn-primary text-sm" onClick={handleResume}>{L("resumeButton", "Resume")}</button>
        )}
        {(listening || paused) && (
          <button type="button" className="btn btn-secondary text-sm" onClick={handleStop}>{L("stopButton", "Stop")}</button>
        )}
      </div>

      {error && (
        <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">{error}</p>
      )}

      <div>
        <label htmlFor="stt-interim" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          {listening ? L("interimLabel", "Listening…") : paused ? L("interimPausedLabel", "Paused — interim text") : L("interimIdleLabel", "Speech preview (not listening)")}
        </label>
        <div id="stt-interim" aria-live="polite" className="min-h-[2.5rem] rounded-lg border p-3 text-sm italic" style={inputStyle}>
          {interim || "—"}
        </div>
      </div>

      <div>
        <label htmlFor="stt-transcript" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          {L("transcriptLabel", "Transcript (editable)")}
        </label>
        <textarea
          id="stt-transcript"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={8}
          className="w-full rounded-lg border p-3 shadow-sm outline-none"
          style={inputStyle}
        />
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>
            {fmt(L("charStats", "≈ {c} characters · {w} words"), { c: transcript.length, w: words })}
          </span>
          <span className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-secondary inline-flex items-center gap-1.5 text-sm" aria-label={L("copyButton", "Copy")} title={L("copyButton", "Copy")} disabled={!transcript} onClick={() => void copyTranscript()}><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>{L("copyButton", "Copy")}</button>
            <button type="button" className="btn btn-secondary text-sm" disabled={!transcript && !interim} onClick={() => { setTranscript(""); setInterim(""); setError(""); }}>{L("clearButton", "Clear")}</button>
            <button type="button" className="btn btn-primary text-sm" disabled={!transcript} onClick={downloadTxt}>{L("downloadTxt", "Download .txt")}</button>
          </span>
        </div>
      </div>

      <p className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>
        {L("note", "🎙️ Recognition uses the browser Web Speech API: Chrome and similar browsers send the audio to the vendor speech service for transcription, so you need a connection. ToolHub never receives or stores audio, and the final text stays only in your browser: edit it, copy it or download it as .txt. Live dictation is not yet available in Firefox.")}
      </p>
    </div>
  );
}
