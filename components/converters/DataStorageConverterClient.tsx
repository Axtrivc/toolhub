'use client'

import { makeUnitConverter } from '../calculators/makeUnitConverter'
import { dataStorageConverterL10n } from '@/lib/i18n/tools-l10n/data-storage-converter'

/**
 * 批量单位转换器 - 全部用通用转换工厂,每个仅需几行配置
 * 这些都是线性比例转换,适合 makeUnitConverter
 */

// ── 数据存储(双轨:十进制 KB/MB/GB 1000 基 + 二进制 KiB/MiB/GiB 1024 基)──
// 基准单位 = byte。十进制(SI)是硬盘/网速标称口径,二进制(IEC)是操作系统显示口径。
// 比特系按电信惯例 1000 基(1 Mbit = 125000 bytes),网速 "100 Mb" → 12.5 MB/s。
export const DataStorageConverterClient = makeUnitConverter({
  slug: 'data-storage-converter',
  l10n: dataStorageConverterL10n,
  defaultValue: '1',
  defaultFrom: 'gb',
  defaultTo: 'mb',
  digits: 3,
  units: {
    // 十进制(SI,1000 基)
    b: { label: 'Bytes (B)', factor: 1 },
    kb: { label: 'Kilobytes (KB)', factor: 1000 },
    mb: { label: 'Megabytes (MB)', factor: 1000 ** 2 },
    gb: { label: 'Gigabytes (GB)', factor: 1000 ** 3 },
    tb: { label: 'Terabytes (TB)', factor: 1000 ** 4 },
    pb: { label: 'Petabytes (PB)', factor: 1000 ** 5 },
    // 二进制(IEC,1024 基)
    kib: { label: 'Kibibytes (KiB)', factor: 1024 },
    mib: { label: 'Mebibytes (MiB)', factor: 1024 ** 2 },
    gib: { label: 'Gibibytes (GiB)', factor: 1024 ** 3 },
    tib: { label: 'Tebibytes (TiB)', factor: 1024 ** 4 },
    pib: { label: 'Pebibytes (PiB)', factor: 1024 ** 5 },
    // 比特系(1000 基,1 byte = 8 bit)
    bit: { label: 'Bits (bit)', factor: 1 / 8 },
    kbit: { label: 'Kilobits (Kb)', factor: 1000 / 8 },
    mbit: { label: 'Megabits (Mb)', factor: 1000 ** 2 / 8 },
    gbit: { label: 'Gigabits (Gb)', factor: 1000 ** 3 / 8 },
  },
  note: '💾 Decimal units (KB = 1000 B) match drive and network labels; binary units (KiB = 1024 B) match OS reports. Bits are 1000-based (1 byte = 8 bits).',
})
