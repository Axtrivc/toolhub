'use client'

import type { PDFDocument } from "pdf-lib"

// 主题感知的控件配色(与全站 var 体系一致,参照 QRCodeGeneratorClient)
export const inputStyle = {
  borderColor: "rgb(var(--border-strong))",
  backgroundColor: "rgb(var(--bg-card))",
  color: "rgb(var(--text))",
};

// {n}/{name}/{list} 等模板变量替换
export function fmt(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{(\w+)\}/g, (m, k) => {
    const key = String(k);
    return key in vars ? String(vars[key]) : m;
  });
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// TS 5.9 的 BlobPart 需要 ArrayBuffer 背景的 Uint8Array;拷贝一次以收敛类型
export function toBlobPart(bytes: Uint8Array): BlobPart {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return copy;
}

export function isPdfFile(file: File): boolean {
  return file.type === "application/pdf" || /\.pdf$/i.test(file.name);
}

// 加载 PDF:加密文件抛 EncryptedPDFError,损坏文件抛其他异常
// 注意:pdf-lib 的 EncryptedPDFError 继承 Error,但其 ES5 编译产物中 super() 返回新对象,
// 实例原型链指向 Error.prototype,err.name 与 instanceof 均不可靠;只能据其固定消息判别。
export async function createPdf() {
  const { PDFDocument } = await import("pdf-lib");
  return PDFDocument.create();
}

export async function loadPdf(buf: ArrayBuffer): Promise<PDFDocument> {
  const { PDFDocument } = await import("pdf-lib");
  return PDFDocument.load(buf);
}

export function isEncryptedPdfError(err: unknown): boolean {
  return err instanceof Error && /is encrypted/.test(err.message);
}
