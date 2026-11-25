'use client'

import { toNumStrict } from '@/lib/format'

/**
 * 第三批计算器 - 健康类 + 数学类 + 金融类
 * 数学/金融类用 makeCalculatorClient 配置引擎;
 * 健康类 4 个(calorie/bmr/water-intake/ideal-weight)为自定义 client:
 * 支持 metric/imperial 单位切换(英制按 1lb=0.45359237kg、1in=2.54cm 换算成
 * 公制后走原公式),初始恒公制保证 SSR/水合一致。
 */

// ── 健康类 ──

// 换算常数(精确定义):1 in = 2.54 cm,1 lb = 0.45359237 kg
export const CM_PER_IN = 2.54

export const LB_PER_KG = 0.45359237

/** B1 粘贴宽容化解析:与旧 Number() 逐点同义(空串按 0、非法返回 NaN),
 * 额外容忍从账单复制的带格式数字("$1,200"/"1 200"/"18%")。
 * 英制 ft+in 组合字段的半填态(只填了英尺)因此保持可实时出结果。 */
export function parseField(s: string): number {
  return s.trim() === '' ? 0 : toNumStrict(s)
}

export type Unit = 'metric' | 'imperial'

/** 输入框字符串换算:空/非法/非正值保留空串,避免切换单位把 '' 变成 '0' */
export function convertInput(s: string, factor: number): string {
  if (s.trim() === '') return ''
  // B1 粘贴宽容化:toNumStrict 与原 Number 同样对非法输入返回 NaN(拒绝语义不变),
  // 但 "$1,200"/"1 200"/"18%" 这类带格式的复制数字可直接换算
  const n = toNumStrict(s)
  if (!isFinite(n) || n <= 0) return ''
  return String(Number((n * factor).toFixed(1)))
}

/** 总英寸 → (ft, in) 双输入框字符串;英寸保留 1 位小数,四舍五入满 12 时进位到英尺 */
export function splitInches(totalIn: number): [string, string] {
  let ft = Math.floor(totalIn / 12)
  let inch = Number((totalIn - ft * 12).toFixed(1))
  if (inch >= 12) {
    ft += 1
    inch = 0
  }
  return [String(ft), String(inch)]
}

/** 切到目标单位制时换算身高 (cm ↔ ft+in) 并保留数值,不清空 */
export function convertHeightFields(
  u: Unit,
  height: string,
  heightFt: string,
  heightIn: string,
): { height: string; heightFt: string; heightIn: string } {
  if (u === 'imperial') {
    const cm = Number(height)
    const [ft, inch] = isFinite(cm) && cm > 0 ? splitInches(cm / CM_PER_IN) : ['', '']
    return { height, heightFt: ft, heightIn: inch }
  }
  const totalIn = Number(heightFt) * 12 + Number(heightIn)
  const cm = isFinite(totalIn) && totalIn > 0 ? String(Number((totalIn * CM_PER_IN).toFixed(1))) : ''
  return { height: cm, heightFt, heightIn }
}

/** 切到目标单位制时换算 (weight, heightCm, heightFt, heightIn) 并保留数值,不清空 */
export function convertUnitFields(
  u: Unit,
  weight: string,
  height: string,
  heightFt: string,
  heightIn: string,
): { weight: string; height: string; heightFt: string; heightIn: string } {
  return {
    weight: convertInput(weight, u === 'imperial' ? 1 / LB_PER_KG : LB_PER_KG),
    ...convertHeightFields(u, height, heightFt, heightIn),
  }
}

/** CSV 字段转义:含逗号/引号/换行则双引号包裹,内部引号翻倍(与工厂同款) */
export function csvEscape(s: string): string {
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

/** 单位制切换按钮组(metric | imperial),样式与 BMICalculatorClient 一致 */
export function UnitToggle({ unit, onSwitch, L }: {
  unit: Unit
  onSwitch: (u: Unit) => void
  L: (key: string, fb: string) => string
}) {
  return (
    <div className="flex gap-2">
      {(['metric', 'imperial'] as const).map((u) => (
        <button
          key={u}
          type="button"
          onClick={() => onSwitch(u)}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            unit === u ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          }`}
        >
          {u === 'metric' ? L('metric', 'Metric (cm / kg)') : L('imperial', 'Imperial (ft/in / lb)')}
        </button>
      ))}
    </div>
  )
}

/** 下拉选择字段(样式与工厂/手写计算器的 select 一致) */
export function CalcSelect({ id, label, value, onChange, options }: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  options: { label: string; value: string }[]
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium" style={{ color: 'rgb(var(--text-muted))' }}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border p-3 shadow-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200" style={{ borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  )
}

// 工具函数:最大公约数(欧几里得算法)
export function gcd(a: number, b: number): number {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b) { [a, b] = [b, a % b] }
  return a || 1
}
