'use client'

import { getCalculatorSample } from '@/lib/tool-samples'

/** 读取示例(无则 undefined);统一 selVars 内联主题样式 */
export function getCalculatorSampleSafe(slug: string): Record<string, string> | undefined {
  return getCalculatorSample(slug)
}

export const selVars = { borderColor: 'rgb(var(--border-strong))', backgroundColor: 'rgb(var(--bg-card))', color: 'rgb(var(--text))' }
