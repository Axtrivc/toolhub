'use client'

import { createContext } from 'react'
import type { ToolLiteMeta } from '@/lib/related-tools'

export type ToolLink = Pick<ToolLiteMeta, 'slug' | 'name' | 'shortIntro' | 'category' | 'icon' | 'featured'>
export const NextToolsContext = createContext<ToolLink[]>([])
