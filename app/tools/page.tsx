import { categoryAnchor } from '@/lib/category-anchor'
import type { Metadata } from 'next'
import { getToolsByCategory, getPublishedTools } from '@/lib/tools'
import { SITE_NAME, jsonLdStringify } from '@/lib/seo'
import { buildItemListJsonLd } from '@/lib/seo'
import {
  ToolCategoryPills,
  ToolDirectoryCard,
  ToolDirectoryFilter,
  ToolDirectoryHeading,
  ToolDirectoryHeroBody,
  ToolDirectoryTitle,
} from '@/components/ToolDirectoryCards'

export const metadata: Metadata = {
  title: 'All Tools',
  description: `Browse all ${getPublishedTools().length} free online tools on ${SITE_NAME}. Calculators, converters, text and developer utilities — organized by category.`,
  alternates: { canonical: '/tools/' },
  openGraph: {
    title: `All Tools | ${SITE_NAME}`,
    description: `Browse all ${getPublishedTools().length} free online tools, organized by category.`,
    url: '/tools/',
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — All Tools`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `All Tools | ${SITE_NAME}`,
    description: `Browse all ${getPublishedTools().length} free online tools, organized by category.`,
    images: ['/og.png'],
  },
}

export default function ToolsHubPage() {
  // 按分类分组,并按分类内工具数量降序(大类在前)
  const grouped = getToolsByCategory()
  const categories = Object.entries(grouped).sort((a, b) => b[1].length - a[1].length)
  const all = getPublishedTools()
  const itemListLd = buildItemListJsonLd()

  return (
    <div className="container-page py-12 md:py-24">
      {/* ItemList 结构化数据 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdStringify(itemListLd) }}
      />

      {/* Hero(H1 与说明均经客户端组件取当前语言;SSR 恒英文,SEO 标题由 metadata 保证) */}
      <section className="mb-10 max-w-3xl">
        <ToolDirectoryTitle />
        <ToolDirectoryHeroBody count={all.length} />
      </section>

      {/* 分类目录快速跳转 —— 统一回首页并选中分类(与首页交互一致),
          不再使用页内 # 锚点,避免用户留在这个只读列表页。
          胶囊文案经客户端组件 ToolCategoryPills 本地化(tc 分类名)。 */}
      <ToolCategoryPills
        categories={categories.map(([category, categoryTools]) => [category, categoryTools.length])}
      />

      {/* 目录内过滤:客户端显隐 SSR 卡片,不改变抓取到的 HTML */}
      <ToolDirectoryFilter total={all.length} />

      {/* 分类分组展示全量工具(卡片/标题由客户端组件本地化)。
          不设 id 锚点:分类名含空格不是合法 id,且分类跳转已统一走首页 ?category= 深链。 */}
      {categories.map(([category, categoryTools]) => (
        <section key={category} id={categoryAnchor(category)} data-tool-section="" className="mb-16 md:mb-24">
          <ToolDirectoryHeading category={category} count={categoryTools.length} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {categoryTools.map((tool) => (
              <ToolDirectoryCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>
      ))}

      {/* SEO 文案区(静态导出 SSR 恒英文;SEO 文案不跟随语言切换,保持抓取稳定) */}
      <section className="prose-content mt-16 max-w-3xl">
        <h2>One Toolbox for Everyday Tasks</h2>
        <p>
          Instead of hunting down a different website for every small job, ToolHub puts the utilities
          you reach for most in one place. Need to convert kilograms to pounds, calculate a mortgage
          payment, format a JSON payload, or generate a strong password? It is all here, and it all
          runs locally in your browser.
        </p>
        <p>
          Browse the directory by category to choose the right utility for your task. Many tools
          process inputs locally in the browser; check the individual tool page for supported
          formats, limitations, and any network-dependent behavior. No account is needed to browse.
        </p>
      </section>
    </div>
  )
}
