'use client'

import { useRef, useState } from "react"
import { useApp } from "@/components/providers/AppProviders"
import { tui } from "@/lib/i18n/tool-l10n-accessors/tools/speechPdfTools"
import { fmt, downloadBlob, inputStyle, isPdfFile, loadPdf, createPdf, toBlobPart } from './speechPdfTools.shared'

// ─────────── PDF Merger ───────────

type MergeItem = {
  id: number;
  name: string;
  pages: number;
  buf: ArrayBuffer | null;
  error: "corrupt" | "notpdf" | null;
};

export function PdfMergerClient() {
  const { locale } = useApp();
  const L = (key: string, fb: string) => tui("pdf-merger", locale, key, fb);

  const [items, setItems] = useState<MergeItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [doneMsg, setDoneMsg] = useState("");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const nextIdRef = useRef(1);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const addFiles = async (files: File[]) => {
    const additions: MergeItem[] = [];
    for (const file of files) {
      if (!isPdfFile(file)) {
        additions.push({ id: nextIdRef.current++, name: file.name, pages: 0, buf: null, error: "notpdf" });
        continue;
      }
      try {
        const buf = await file.arrayBuffer();
        const doc = await loadPdf(buf);
        additions.push({ id: nextIdRef.current++, name: file.name, pages: doc.getPageCount(), buf, error: null });
      } catch {
        // 损坏或加密的 PDF 一律标记 errCorrupt 并排除在合并之外
        additions.push({ id: nextIdRef.current++, name: file.name, pages: 0, buf: null, error: "corrupt" });
      }
    }
    setItems((prev) => [...prev, ...additions]);
    setResult(null);
    setDoneMsg("");
  };

  const valid = items.filter((item) => item.error === null && item.buf !== null);
  const canMerge = valid.length >= 2 && !processing;

  const move = (index: number, delta: number) => {
    setItems((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      const tmp = next[index];
      next[index] = next[target];
      next[target] = tmp;
      return next;
    });
  };

  const removeItem = (id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMerge = async () => {
    if (!canMerge) return;
    setProcessing(true);
    setDoneMsg("");
    setResult(null);
    try {
      const out = await createPdf();
      for (const item of valid) {
        const src = await loadPdf(item.buf as ArrayBuffer);
        const copied = await out.copyPages(src, src.getPageIndices());
        for (const page of copied) out.addPage(page);
      }
      const bytes = await out.save();
      setResult(bytes);
      setDoneMsg(fmt(L("mergeDone", "Merge ready: {n} files → merged.pdf"), { n: valid.length }));
    } catch {
      setDoneMsg(fmt(L("errCorrupt", "Could not read {name}: damaged or password-protected PDF"), { name: "?" }));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); void addFiles(Array.from(e.dataTransfer.files)); }}
        className={"flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center" + (dragging ? " border-blue-400 bg-blue-50 dark:bg-blue-950/40" : "")}
        style={inputStyle}
      >
        <button type="button" className="btn btn-primary text-sm" onClick={() => inputRef.current?.click()}>
          {L("chooseFiles", "Choose PDF files")}
        </button>
        <p className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>
          {items.length > 0 ? L("dropHintShort", "Drop more PDFs here") : L("dropHint", "or drag and drop your PDFs here")}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          className="hidden"
          onChange={(e) => { void addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }}
        />
      </div>

      {items.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">{fmt(L("fileListLabel", "Files ({n})"), { n: items.length })}</p>
          <ul className="space-y-2">
            {items.map((item, index) => (
              <li key={item.id} className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm" style={inputStyle}>
                {item.error === null ? (
                  <>
                    <span className="min-w-0 flex-1 truncate" title={item.name}>{item.name}</span>
                    <span style={{ color: "rgb(var(--text-muted))" }}>
                      {item.pages === 1 ? L("pagesOne", "1 page") : fmt(L("pagesCount", "{n} pages"), { n: item.pages })}
                    </span>
                  </>
                ) : (
                  <span className="min-w-0 flex-1 truncate text-red-600 dark:text-red-400">
                    {item.error === "notpdf"
                      ? fmt(L("errNotPdf", "Only PDF files are supported: {name}"), { name: item.name })
                      : fmt(L("errCorrupt", "Could not read {name}: damaged or password-protected PDF"), { name: item.name })}
                  </span>
                )}
                <span className="flex gap-1">
                  <button type="button" className="btn btn-secondary px-2 py-1 text-xs" disabled={index === 0} onClick={() => move(index, -1)} title={L("moveUp", "Move up")}>↑</button>
                  <button type="button" className="btn btn-secondary px-2 py-1 text-xs" disabled={index === items.length - 1} onClick={() => move(index, 1)} title={L("moveDown", "Move down")}>↓</button>
                  <button type="button" className="btn btn-secondary px-2 py-1 text-xs" onClick={() => removeItem(item.id)} title={L("removeItem", "Remove")}>✕</button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {items.length > 0 && valid.length < 2 && (
        <p className="text-sm text-amber-700 dark:text-amber-400">{L("errNeedTwo", "Add at least two valid PDFs to merge")}</p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {result ? (
          <button type="button" className="btn btn-primary text-sm" onClick={() => downloadBlob(new Blob([toBlobPart(result)], { type: "application/pdf" }), "merged.pdf")}>⬇ merged.pdf</button>
        ) : (
          <button type="button" className="btn btn-primary text-sm" disabled={!canMerge} onClick={() => void handleMerge()}>{L("mergeButton", "Merge into merged.pdf")}</button>
        )}
        {processing && <span className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>{L("processing", "Merging…")}</span>}
        {doneMsg && !processing && <span className="text-sm font-medium">{doneMsg}</span>}
      </div>

      <p className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>
        {L("note", "🔒 Your PDFs never leave the browser: merging is 100% local with pdf-lib, with no uploads and no storage. Reorder the list before merging and download merged.pdf with the pages copied exactly as they are, without recompression.")}
      </p>
    </div>
  );
}
