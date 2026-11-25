'use client'

import { useRef, useState } from "react"
import { useApp } from "@/components/providers/AppProviders"
import { tui } from "@/lib/i18n/tool-l10n-accessors/tools/speechPdfTools"
import { buildZip } from "@/lib/zip-store"
import { fmt, downloadBlob, inputStyle, isPdfFile, loadPdf, createPdf, toBlobPart, isEncryptedPdfError } from './speechPdfTools.shared'

// ─────────── PDF Splitter ───────────

type RangeError = "rangeErrSyntax" | "rangeErrOrder" | "rangeErrBounds" | "rangeErrEmpty";

type RangeGroup = { a: number; b: number };

// 解析保留用户输入的分组(供「每组一个 PDF 的 ZIP」用),同时输出摊平去重
// 排序后的页列表(单 PDF 模式与预览用)。
type RangeResult =
  | { ok: true; pages: number[]; groups: RangeGroup[] }
  | { ok: false; key: RangeError; vars: Record<string, string | number> };

function parseRange(text: string, max: number): RangeResult {
  const t = text.trim();
  if (!t) return { ok: false, key: "rangeErrEmpty", vars: {} };
  const pages: number[] = [];
  const groups: RangeGroup[] = [];
  for (const part of t.split(",")) {
    const seg = part.trim();
    const m = /^(\d{1,5})(?:\s*-\s*(\d{1,5}))?$/.exec(seg);
    if (!m) return { ok: false, key: "rangeErrSyntax", vars: { s: seg } };
    const a = parseInt(m[1] ?? "", 10);
    const b = m[2] !== undefined ? parseInt(m[2], 10) : a;
    if (!Number.isFinite(a) || (m[2] !== undefined && !Number.isFinite(b))) {
      return { ok: false, key: "rangeErrSyntax", vars: { s: seg } };
    }
    if (b < a) return { ok: false, key: "rangeErrOrder", vars: { a, b } };
    if (a < 1 || b > max) return { ok: false, key: "rangeErrBounds", vars: { n: a < 1 ? a : b, t: max } };
    groups.push({ a, b });
    for (let p = a; p <= b; p++) {
      if (!pages.includes(p)) pages.push(p);
    }
  }
  pages.sort((x, y) => x - y);
  return { ok: true, pages, groups };
}

const RANGE_FALLBACK: Record<RangeError, string> = {
  rangeErrSyntax: "Invalid syntax: {s}",
  rangeErrOrder: "Range {a}-{b} is reversed",
  rangeErrBounds: "Page {n} does not exist (the document has {t})",
  rangeErrEmpty: "Type at least one page range",
};

export function PdfSplitterClient() {
  const { locale } = useApp();
  const L = (key: string, fb: string) => tui("pdf-splitter", locale, key, fb);

  const [fileName, setFileName] = useState("");
  const [buf, setBuf] = useState<ArrayBuffer | null>(null);
  const [pages, setPages] = useState(0);
  const [loadError, setLoadError] = useState<"corrupt" | "encrypted" | "notpdf" | null>(null);
  const [range, setRange] = useState("");
  const [mode, setMode] = useState<"single" | "rangeZip" | "zip">("single");
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [doneMsg, setDoneMsg] = useState("");
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadFile = async (file: File) => {
    setResult(null);
    setDoneMsg("");
    setRange("");
    setLoadError(null);
    setBuf(null);
    setPages(0);
    setFileName(file.name);
    if (!isPdfFile(file)) {
      setLoadError("notpdf");
      return;
    }
    try {
      const ab = await file.arrayBuffer();
      const doc = await loadPdf(ab);
      setBuf(ab);
      setPages(doc.getPageCount());
    } catch (err) {
      setLoadError(isEncryptedPdfError(err) ? "encrypted" : "corrupt");
    }
  };

  const parsed = pages > 0 ? parseRange(range, pages) : null;

  const handleSplit = async () => {
    if (!buf || !parsed || !parsed.ok || processing) return;
    setProcessing(true);
    setDoneMsg("");
    setResult(null);
    try {
      const src = await loadPdf(buf);
      const indices = parsed.pages.map((p) => p - 1);
      if (mode === "single") {
        const out = await createPdf();
        const copied = await out.copyPages(src, indices);
        for (const page of copied) out.addPage(page);
        const bytes = await out.save();
        setResult({ blob: new Blob([toBlobPart(bytes)], { type: "application/pdf" }), name: "split.pdf" });
        setDoneMsg(fmt(L("doneSingle", "Created split.pdf with {n} pages"), { n: parsed.pages.length }));
      } else if (mode === "rangeZip") {
        // 每个范围分组一个独立 PDF,按输入顺序打包 part-1.pdf、part-2.pdf…
        const entries: { name: string; data: Uint8Array }[] = [];
        let g = 0;
        for (const group of parsed.groups) {
          g++;
          const part = await createPdf();
          const partIndices: number[] = [];
          for (let p = group.a; p <= group.b; p++) partIndices.push(p - 1);
          const copied = await part.copyPages(src, partIndices);
          for (const page of copied) part.addPage(page);
          entries.push({ name: `part-${g}.pdf`, data: await part.save() });
        }
        const zipped = buildZip(entries);
        setResult({ blob: new Blob([toBlobPart(zipped)], { type: "application/zip" }), name: "ranges.zip" });
        setDoneMsg(fmt(L("doneRangeZip", "Created a ZIP with {n} PDFs, one per range group"), { n: entries.length }));
      } else {
        const files: Record<string, Uint8Array> = {};
        let i = 0;
        for (const pageIndex of indices) {
          i++;
          const single = await createPdf();
          const [page] = await single.copyPages(src, [pageIndex]);
          single.addPage(page);
          files["part-" + i + ".pdf"] = await single.save();
        }
        const zipped = buildZip(Object.entries(files).map(([name, data]) => ({ name, data })));
        setResult({ blob: new Blob([toBlobPart(zipped)], { type: "application/zip" }), name: "pages.zip" });
        setDoneMsg(fmt(L("doneZip", "Created a ZIP with {n} one-page PDFs"), { n: parsed.pages.length }));
      }
    } catch {
      setDoneMsg(L("errCorrupt", "Could not read the PDF: it seems damaged"));
    } finally {
      setProcessing(false);
    }
  };

  const rangeFeedback = () => {
    if (!parsed) return null;
    if (parsed.ok) {
      if (parsed.pages.length === 0) {
        return <span className="text-sm text-amber-700 dark:text-amber-400">{L("errNoPages", "No valid pages selected")}</span>;
      }
      return (
        <span className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>
          {fmt(L("previewPages", "{n} pages: {list}"), { n: parsed.pages.length, list: parsed.pages.join(", ") })}
        </span>
      );
    }
    return (
      <span className="text-sm text-red-600 dark:text-red-400">{fmt(L(parsed.key, RANGE_FALLBACK[parsed.key]), parsed.vars)}</span>
    );
  };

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
          {fileName ? fileName : L("dropHint", "or drag and drop a PDF here")}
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

      {buf !== null && pages > 0 && (
        <div className="space-y-4">
          <p className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>
            {fmt(L("pageCount", "The document has {n} pages"), { n: pages })}
          </p>

          <div>
            <label htmlFor="pdf-split-range" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              {L("rangeLabel", "Page ranges")}
            </label>
            <input
              id="pdf-split-range"
              type="text"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              placeholder={L("rangePlaceholder", "e.g. 1-3,5,8-10")}
              className="w-full rounded-lg border p-2.5 shadow-sm outline-none"
              style={inputStyle}
            />
          </div>

          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">{L("previewLabel", "Selected pages")}</p>
            <div className="rounded-lg border p-3" style={inputStyle}>
              {rangeFeedback() ?? <span className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>{L("previewNone", "Type ranges to see the preview")}</span>}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(["single", "rangeZip", "zip"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={"btn text-sm " + (mode === m ? "btn-primary" : "btn-secondary")}>
                {m === "single"
                  ? L("modeSingle", "One PDF with the chosen pages (split.pdf)")
                  : m === "rangeZip"
                    ? L("modeRangeZip", "One PDF per range group (ZIP)")
                    : L("modeZip", "One file per page (ZIP)")}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {result ? (
              <button type="button" className="btn btn-primary text-sm" onClick={() => downloadBlob(result.blob, result.name)}>{"⬇ " + result.name}</button>
            ) : (
              <button
                type="button"
                className="btn btn-primary text-sm"
                disabled={!parsed || !parsed.ok || parsed.pages.length === 0 || processing}
                onClick={() => void handleSplit()}
              >
                {L("splitButton", "Split PDF")}
              </button>
            )}
            {processing && <span className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>{L("processing", "Splitting…")}</span>}
            {doneMsg && !processing && <span className="text-sm font-medium">{doneMsg}</span>}
          </div>
        </div>
      )}

      <p className="text-sm" style={{ color: "rgb(var(--text-muted))" }}>
        {L("note", "🔒 Splitting happens entirely in your browser with pdf-lib: the original file is never modified, nothing is uploaded and nothing is stored. Pick pages with the 1-3,5,8-10 syntax and download a single split.pdf, a ZIP with one PDF per range group, or a ZIP of standalone pages.")}
      </p>
    </div>
  );
}
