'use client'

import { useMemo, useState } from 'react'
import { CalculatorNote } from '../calculator/CalculatorField'
import { useApp } from '@/components/providers/AppProviders'
import { makeRegistryTui } from '@/lib/i18n/tool-l10n-core'
import { AsciiTableL10n } from '@/lib/i18n/tools-l10n/ascii-table'
import { CalculatorField } from '@/components/calculator/CalculatorField'

const CTRL_DESCRIPTIONS: Record<number, string> = {
  0: 'Null', 1: 'Start of Heading', 2: 'Start of Text', 3: 'End of Text', 4: 'End of Transmission',
  5: 'Enquiry', 6: 'Acknowledge', 7: 'Bell', 8: 'Backspace', 9: 'Horizontal Tab', 10: 'Line Feed',
  11: 'Vertical Tab', 12: 'Form Feed', 13: 'Carriage Return', 14: 'Shift Out', 15: 'Shift In',
  16: 'Data Link Escape', 17: 'Device Control 1 (XON)', 18: 'Device Control 2', 19: 'Device Control 3 (XOFF)',
  20: 'Device Control 4', 21: 'Negative Acknowledge', 22: 'Synchronous Idle', 23: 'End of Transmission Block',
  24: 'Cancel', 25: 'End of Medium', 26: 'Substitute', 27: 'Escape', 28: 'File Separator',
  29: 'Group Separator', 30: 'Record Separator', 31: 'Unit Separator', 127: 'Delete',
}


const tui = makeRegistryTui({ 'ascii-table': AsciiTableL10n })

// ── ASCII 表 ──
interface AsciiRow { dec: number; hex: string; bin: string; oct: string; ch: string; name?: string }

function buildAsciiRows(): AsciiRow[] {
  const ctrlNames = ['NUL','SOH','STX','ETX','EOT','ENQ','ACK','BEL','BS','HT','LF','VT','FF','CR','SO','SI','DLE','DC1','DC2','DC3','DC4','NAK','SYN','ETB','CAN','EM','SUB','ESC','FS','GS','RS','US']
  const rows: AsciiRow[] = []
  for (let i = 0; i < 128; i++) {
    rows.push({
      dec: i,
      hex: i.toString(16).toUpperCase().padStart(2, '0'),
      bin: i.toString(2).padStart(8, '0'),
      oct: i.toString(8).padStart(3, '0'),
      // 127(DEL)与 0-31 同为不可打印控制符:空字符格 + 名称标注(note 中对 DEL 的承诺)
      ch: i === 32 ? '(space)' : i < 32 ? ctrlNames[i] : i === 127 ? 'DEL' : String.fromCharCode(i),
      name: i < 32 ? ctrlNames[i] : i === 127 ? 'DEL' : undefined,
    })
  }
  return rows
}

const ASCII_ROWS = buildAsciiRows()

export function AsciiTableClient() {
  const { locale } = useApp()
  const L = (key: string, fb: string) => tui('ascii-table', locale, key, fb)
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()

  const rows = useMemo(() => {
    if (!query) return ASCII_ROWS
    return ASCII_ROWS.filter((r) =>
      r.name?.toLowerCase().includes(query) ||
      r.ch.toLowerCase().includes(query) ||
      String(r.dec).startsWith(query) ||
      r.hex.toLowerCase().startsWith(query.replace(/^0x/, '')) ||
      r.bin.startsWith(query))
  }, [query])

  return (
    <div className="space-y-4">
      <input
        type="search" value={q} onChange={(e) => setQ(e.target.value)}
        // en 占位符刻意短于一行(390px 视口输入框约 286px 可视宽,55 字符串会被拦腰截断);
        // 四种记法各留一个实例,char/dec/hex/bin 与表头 Dec/Hex/Oct/Bin 一一对应
        placeholder={L('searchPlaceholder', 'Search "A", 65, 41, or 01000001…')}
        aria-label={L('searchPlaceholder', 'Search characters or codes')}
        className="w-full rounded-lg border p-3 shadow-sm outline-none transition focus:ring-2"
        style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
      />
      <div className="max-h-[28rem] overflow-auto rounded-lg border border-border bg-card">
        <table className="w-full text-left font-mono text-xs">
          <thead className="sticky top-0">
            <tr style={{ backgroundColor: 'rgb(var(--bg-subtle))' }}>
              {['Dec', 'Hex', 'Oct', 'Bin', 'Char'].map((h) => (
                <th key={h} scope="col" className="border-b px-3 py-2 font-medium" style={{ borderColor: 'rgb(var(--border))', color: 'rgb(var(--text-muted))' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.dec} className="border-b last:border-b-0 hover:bg-slate-100 dark:hover:bg-slate-800" style={{ borderColor: 'rgb(var(--border))' }}>
                <td className="px-3 py-1.5" style={{ color: 'rgb(var(--text))' }}>{r.dec}</td>
                <td className="px-3 py-1.5" style={{ color: 'rgb(var(--text))' }}>0x{r.hex}</td>
                <td className="px-3 py-1.5" style={{ color: 'rgb(var(--text-subtle))' }}>{r.oct}</td>
                <td className="px-3 py-1.5" style={{ color: 'rgb(var(--text-subtle))' }}>{r.bin}</td>
                <td className="px-3 py-1.5" style={{ color: 'rgb(var(--text))' }}>
                  {r.name ? (
                    <span
                      className="inline-block rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide"
                      title={CTRL_DESCRIPTIONS[r.dec] ?? r.name}
                      style={{ backgroundColor: 'rgb(var(--bg-subtle))', borderColor: 'rgb(var(--border))' }}
                    >
                      {r.name}
                    </span>
                  ) : r.ch}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CalculatorNote>{L('note', '🔢 ASCII covers codes 0-127. Control characters (0-31) are named but unprintable; code 127 is DEL. Everything beyond is extended encodings or Unicode.')}</CalculatorNote>
    </div>
  )
}
