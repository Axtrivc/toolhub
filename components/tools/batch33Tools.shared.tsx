'use client'



export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export const selectStyle = {
  borderColor: 'rgb(var(--border-strong))',
  backgroundColor: 'rgb(var(--bg-card))',
  color: 'rgb(var(--text))',
} as const
