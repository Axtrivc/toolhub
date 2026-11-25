'use client'

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { ImageCompressorL10n } from '@/lib/i18n/tools-l10n/image-compressor'

const tui = makeRegistryTui({ 'image-compressor': ImageCompressorL10n })

// ══════════════════════ 🗜️ Image Compressor ══════════════════════

interface CompressResult { url: string; size: number; mime: string }

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function extOf(mime: string): string {
  if (mime === 'image/jpeg') return 'jpg'
  if (mime === 'image/webp') return 'webp'
  return 'png'
}

// 与 ImageResizer 同口径:20MB 上传拦截 + 画布安全上限(超限时部分浏览器
// 会把 canvas 静默渲染成空白图 / toBlob 返回 null,必须渲染前拦截)
const MAX_BYTES = 20 * 1024 * 1024

const MAX_SIDE = 8192

const MAX_PIXELS = 40 * 1000 * 1000

export function ImageCompressorClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('image-compressor', locale, key, fb)

  const [imgSrc, setImgSrc] = useState('')
  const [imgName, setImgName] = useState('image')
  const [origSize, setOrigSize] = useState(0)
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null)
  const [format, setFormat] = useState<'jpeg' | 'webp'>('jpeg')
  const [quality, setQuality] = useState(0.75)
  const [result, setResult] = useState<CompressResult | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  // 解码失败标记:失败时重新展示上传区,否则用户只剩一条错误、无法换文件重试
  const [imgFailed, setImgFailed] = useState(false)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const outUrlRef = useRef('')

  const handleFile = useCallback((file: File) => {
    setError('')
    setImgFailed(false)
    if (!file.type.startsWith('image/')) {
      setError(L('errUploadImage', 'Please upload an image file (PNG, JPG, or WebP).'))
      return
    }
    if (file.size > MAX_BYTES) {
      setError(L('errFileTooLarge', 'File is too large ({size}). Maximum size is 20 MB.').replace('{size}', formatBytes(file.size)))
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setImgSrc(reader.result as string)
      setImgName(file.name.replace(/\.[^.]+$/, '') || 'image')
      setOrigSize(file.size)
      setNatural(null)
      setResult(null)
    }
    reader.onerror = () => setError(L('errReadFile', 'Could not read the file.'))
    reader.readAsDataURL(file)
  }, [locale])

  const onInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }, [handleFile])

  const onDrop = useCallback((e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }, [handleFile])

  // 解码原图(尺寸不变 —— 本工具只重编码,不改分辨率)
  useEffect(() => {
    if (!imgSrc) {
      imgRef.current = null
      return
    }
    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (cancelled) return
      imgRef.current = img
      setNatural({ w: img.naturalWidth, h: img.naturalHeight })
    }
    img.onerror = () => {
      if (cancelled) return
      imgRef.current = null
      setImgFailed(true)
      setError(L('errDecodeImage', 'Could not decode the image file.'))
    }
    img.src = imgSrc
    return () => { cancelled = true }
  }, [imgSrc, locale])

  const outMime = format === 'jpeg' ? 'image/jpeg' : 'image/webp'

  // 防抖重编码:原始分辨率 canvas 重绘 + toBlob 测真实体积
  useEffect(() => {
    if (!imgRef.current || !natural) {
      setResult(null)
      return
    }
    if (natural.w > MAX_SIDE || natural.h > MAX_SIDE || natural.w * natural.h > MAX_PIXELS) {
      setResult(null)
      setError(L('errTooLarge', 'This image is too large to re-encode in-browser — keep each side at 8192 px or below and the total under 40 megapixels.'))
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      const img = imgRef.current
      if (!img) return
      const canvas = document.createElement('canvas')
      canvas.width = natural.w
      canvas.height = natural.h
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      // JPEG 无透明通道:透明像素会被编码成黑色 → 先铺白底(与 image-resizer 同做法)
      if (outMime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, natural.w, natural.h)
      }
      ctx.drawImage(img, 0, 0)
      canvas.toBlob((blob) => {
        if (cancelled) return
        if (!blob) {
          setError(L('errEncodeFailed', 'Encoding failed — the browser could not generate the image. Try a different quality.'))
          return
        }
        // 老 Safari 的 toBlob 不认识 image/webp,会静默回退 PNG → 显式报错而非伪装成功
        if (outMime === 'image/webp' && blob.type !== 'image/webp') {
          setError(L('errWebpUnsupported', 'Your browser cannot encode WebP. Use a current Chrome, Edge, Firefox, or Safari 14+, or choose JPEG output.'))
          setResult(null)
          return
        }
        setError('')
        if (outUrlRef.current) URL.revokeObjectURL(outUrlRef.current)
        const url = URL.createObjectURL(blob)
        outUrlRef.current = url
        setResult({ url, size: blob.size, mime: blob.type })
      }, outMime, quality)
    }, 300)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [imgSrc, natural, outMime, quality, locale])

  useEffect(() => () => { if (outUrlRef.current) URL.revokeObjectURL(outUrlRef.current) }, [])

  const download = useCallback(() => {
    if (!result) return
    const a = document.createElement('a')
    a.href = result.url
    a.download = `${imgName}-compressed.${extOf(result.mime)}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }, [result, imgName])

  const savedPct = result && origSize > 0 ? Math.round((1 - result.size / origSize) * 100) : 0

  return (
    <div className="space-y-5">
      {(!imgSrc || imgFailed) && (
        <label
          htmlFor="compressor-upload"
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 text-center transition ${dragging ? 'border-blue-400 bg-blue-50/50 dark:bg-blue-950/20' : ''}`}
          style={{ borderColor: dragging ? undefined : 'rgb(var(--border-strong))' }}
        >
          <span className="text-4xl" aria-hidden="true">🗜️</span>
          <span className="mt-3 text-sm font-medium" style={{ color: 'rgb(var(--text))' }}>
            {L('uploadPrompt', 'Click to upload or drag & drop')}
          </span>
          <span className="mt-1 text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
            {L('uploadHint', 'PNG, JPG, or WebP — never uploaded anywhere')}
          </span>
          <input id="compressor-upload" type="file" accept="image/*" onChange={onInputChange} className="hidden" />
        </label>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300">
          ⚠️ {error}
        </div>
      )}

      {imgSrc && natural && (
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgSrc} alt={L('sourceAlt', 'Uploaded source')} className="h-20 w-20 rounded-lg border object-contain" style={{ borderColor: 'rgb(var(--border))' }} />
            <div className="flex-1">
              <div className="text-sm font-medium" style={{ color: 'rgb(var(--text))' }}>{imgName}</div>
              <div className="text-xs" style={{ color: 'rgb(var(--text-subtle))' }}>
                {natural.w} × {natural.h} px · {formatBytes(origSize)}
              </div>
            </div>
            <label htmlFor="compressor-reupload" className="btn btn-secondary cursor-pointer text-xs">
              {L('change', 'Change')}
              <input id="compressor-reupload" type="file" accept="image/*" onChange={onInputChange} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-2" style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
            <div>
              <label htmlFor="ic-format" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{L('outputFormat', 'Output format')}</label>
              <select id="ic-format" value={format} onChange={(e) => setFormat(e.target.value as 'jpeg' | 'webp')}
                className="w-full rounded-lg border p-2.5 text-sm shadow-sm outline-none transition focus:ring-2"
                style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}>
                <option value="jpeg">JPEG</option>
                <option value="webp">WebP</option>
              </select>
            </div>
            <div>
              <label htmlFor="ic-quality" className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>
                {L('qualityLabel', 'Quality —')} {Math.round(quality * 100)}%
              </label>
              <input id="ic-quality" type="range" min={0.05} max={1} step={0.01} value={quality}
                onChange={(e) => setQuality(Number(e.target.value))} className="calc-slider"
                style={{ background: `linear-gradient(to right, rgb(var(--primary)) ${((quality - 0.05) / 0.95) * 100}%, rgb(var(--slider-track)) ${((quality - 0.05) / 0.95) * 100}%)` }} />
            </div>
          </div>

          {result && (
            <div className="flex flex-col items-start gap-4 rounded-lg border p-4 sm:flex-row sm:items-center" style={{ borderColor: 'rgb(var(--border))', backgroundColor: 'rgb(var(--bg-card))' }} role="status" aria-live="polite">
              {/* 窄屏纵向堆叠:否则 flex-1 文本区被缩到几十 px,「12.5 KB → 10.1 KB」逐词竖排折行 */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={result.url} alt={L('compressedAlt', 'Compressed preview')} className="max-h-24 max-w-32 rounded-lg border object-contain" style={{ borderColor: 'rgb(var(--border))' }} />
              <div className="flex-1 text-sm" style={{ color: 'rgb(var(--text))' }}>
                <div className="font-semibold">{formatBytes(origSize)} → {formatBytes(result.size)}</div>
                <div className={`mt-1 font-mono text-xs ${savedPct > 0 ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}`}>
                  {extOf(result.mime).toUpperCase()} · q{Math.round(quality * 100)}
                  {savedPct > 0
                    ? ` · ${savedPct}% ${L('smaller', 'smaller')}`
                    : ` · ${Math.abs(savedPct)}% ${L('larger', 'larger — lower the quality or pick WebP')}`}
                </div>
              </div>
              <button type="button" onClick={download} className="btn btn-primary text-sm">{L('download', 'Download')}</button>
            </div>
          )}
        </div>
      )}

      <CalculatorNote>{L('note', '🔒 100% client-side: the image is decoded and re-encoded by an in-browser canvas at its original dimensions — nothing is uploaded. The output size shown is the real encoded file measured with canvas.toBlob, not an estimate. 70-85 quality is the usual sweet spot; WebP typically lands 25-35% smaller than JPEG at the same quality.')}</CalculatorNote>
    </div>
  )
}
