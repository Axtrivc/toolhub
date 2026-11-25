'use client'

import { useRef, useState } from "react"
import { useApp } from "@/components/providers/AppProviders"
import { tui } from "@/lib/i18n/tool-l10n-accessors/tools/speechPdfTools"
import { downloadBlob, inputStyle, isPdfFile, loadPdf, createPdf, toBlobPart, isEncryptedPdfError } from './speechPdfTools.shared'

function formatBytes(n: number): string {
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  return (n / (1024 * 1024)).toFixed(2) + " MB";
}

// ─────────── PDF Compressor ───────────

export function PdfCompressorClient() {
  const { locale } = useApp();
  const L = (key: string, fb: string) => tui("pdf-compressor", locale, key, fb);

  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [buf, setBuf] = useState<ArrayBuffer | null>(null);
  const [loadError, setLoadError] = useState<"corrupt" | "encrypted" | "notpdf" | null>(null);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [before, setBefore] = useState(0);
  const [after, setAfter] = useState(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadFile = async (file: File) => {
    setResultBlob(null);
    setLoadError(null);
    setBuf(null);
    setBefore(0);
    setAfter(0);
    setFileName(file.name);
    setFileSize(file.size);
    if (!isPdfFile(file)) {
      setLoadError("notpdf");
      return;
    }
    try {
      const ab = await file.arrayBuffer();
      await loadPdf(ab);
      setBuf(ab);
    } catch (err) {
      setLoadError(isEncryptedPdfError(err) ? "encrypted" : "corrupt");
    }
  };

  const handleCompress = async () => {
    if (!buf || processing) return;
    setProcessing(true);
    setResultBlob(null);
    try {
      const src = await loadPdf(buf);
      const out = await createPdf();
      const copied = await out.copyPages(src, src.getPageIndices());
      for (const page of copied) out.addPage(page);
      const bytes = await out.save({ useObjectStreams: true });
      setBefore(fileSize);
      setAfter(bytes.length);
      setResultBlob(new Blob([toBlobPart(bytes)], { type: "application/pdf" }));
    } catch {
      setLoadError("corrupt");
    } finally {
      setProcessing(false);
    }
  };

  const pct = before > 0 ? Math.abs(Math.round(((after - before) / before) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); void loadFile(e.dataTransfer.files[0]); }}
        className={"flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center" + (dragging ? " border-blue-400 bg-blue-50 dark:bg-blue-950/40" : "")}
        style={inputStyle}
      >
        <button type="button" className="btn btn-primary text-sm" onClick={() => inputRef.current?.click()}>
          {L("chooseFile", "Choose a PDF")}
        </button>
        <p className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>
          {fileName ? fileName + " · " + formatBytes(fileSize) : L("dropHint", "or drag and drop a PDF here")}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadFile(f); e.target.value = ""; }}
        />
      </div>

      {loadError && (
        <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {loadError === "notpdf"
            ? L("errNotPdf", "Only a PDF file is supported")
            : loadError === "encrypted"
              ? L("errEncrypted", "This PDF is password-protected: remove the protection first")
              : L("errCorrupt", "Could not read the PDF: it seems damaged")}
        </p>
      )}

      {buf !== null && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary text-sm" disabled={processing} onClick={() => void handleCompress()}>
              {L("compressButton", "Re-save and compress")}
            </button>
            {processing && <span className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>{L("processing", "Re-saving…")}</span>}
          </div>

          {resultBlob !== null && before > 0 && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border p-4 text-center" style={inputStyle}>
                  <p className="text-xs uppercase tracking-wide" style={{ color: "rgb(var(--text-muted))" }}>{L("beforeLabel", "Before")}</p>
                  <p className="mt-1 text-lg font-semibold">{formatBytes(before)}</p>
                </div>
                <div className="rounded-lg border p-4 text-center" style={inputStyle}>
                  <p className="text-xs uppercase tracking-wide" style={{ color: "rgb(var(--text-muted))" }}>{L("afterLabel", "After")}</p>
                  <p className="mt-1 text-lg font-semibold">{formatBytes(after)}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium">
                  {pct + "% " + (after < before ? L("saved", "saved") : L("grew", "larger"))}
                </span>
                <button type="button" className="btn btn-primary text-sm" onClick={() => downloadBlob(resultBlob, "compressed.pdf")}>
                  {L("downloadCompressed", "Download compressed.pdf")}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <p className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>
        {L("note", "🔒 Everything happens in your browser with pdf-lib: the PDF is re-saved with object streams and nothing is uploaded or stored. Honest expectations: most everyday PDFs shrink, but there is no guarantee — already optimized files barely change and scanned files with images can even grow. Images are never recompressed.")}
      </p>
    </div>
  );
}
