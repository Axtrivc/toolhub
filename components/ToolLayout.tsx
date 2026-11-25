import { getNextToolsLite, getRelatedToolsLite } from '@/lib/related-tools'
import { getToolFaqs } from '@/lib/tool-faqs'
import { getToolFormula } from '@/lib/tool-formulas'
import { ToolPageClient, type ToolLayoutProps } from './ToolPageClient'
import type { ToolLink } from './NextToolsContext'

function link({ slug, name, shortIntro, category, icon }: ToolLink): ToolLink {
  return { slug, name, shortIntro, category, icon }
}

export function ToolLayout(props: ToolLayoutProps) {
  const slug = props.tool.slug
  return <ToolPageClient {...props} related={getRelatedToolsLite(slug).map(link)}
    next={getNextToolsLite(slug).map(link)} formula={getToolFormula(slug)} enFaqs={getToolFaqs(slug)} />
}
