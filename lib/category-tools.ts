import { getPublishedTools } from './tools'
import type { ToolMeta } from './tool-types'

/** The only fields serialized when a server directory uses a client card. */
export type DirectoryTool = Pick<ToolMeta, 'slug' | 'name' | 'shortIntro' | 'category' | 'icon'>

export function toDirectoryTool(tool: ToolMeta): DirectoryTool {
  return {
    slug: tool.slug,
    name: tool.name,
    shortIntro: tool.shortIntro,
    category: tool.category,
    ...(tool.icon ? { icon: tool.icon } : {}),
  }
}

export function getDirectoryTools(category?: string): DirectoryTool[] {
  return getPublishedTools()
    .filter((tool) => !category || tool.category === category)
    .map(toDirectoryTool)
}

export function getCategoryCount(category: string): number {
  return getPublishedTools().reduce((count, tool) => count + Number(tool.category === category), 0)
}
