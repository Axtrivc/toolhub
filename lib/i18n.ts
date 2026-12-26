/**
 * i18n dictionary for shared interface copy (navigation, buttons, footer, etc.).
 *
 * Tool SEO fields stay English; locale switching affects interface elements and
 * localized tool-card names, introductions, and categories.
 * Supported locales: English (default), Español, and Deutsch.
 * Add every new interface key to all three dictionaries.
 */


export type Locale = 'en' | 'es' | 'de'
export { withLocaleHref } from './i18n/locale-href'

/** Supported locales, used by the switcher and locale iterators. */
export const SUPPORTED_LOCALES: Locale[] = ['en', 'es', 'de']

/** Native-language labels for the locale switcher. */
export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
  de: 'Deutsch',
}

/** Short badges for the selected locale. */
export const LOCALE_CODES: Record<Locale, string> = {
  en: 'EN',
  es: 'ES',
  de: 'DE',
}

/** Detect the primary browser language and fall back to English when unsupported. */
export function detectBrowserLocale(): Locale {
  if (typeof navigator === 'undefined') return 'en'
  const browserLanguage = (navigator.language || navigator.languages?.[0] || '').toLowerCase()
  const primary = browserLanguage.split('-')[0]
  if (primary === 'es') return 'es'
  if (primary === 'de') return 'de'
  return 'en'
}

/** Validate persisted or URL-provided locale values. */
export function isLocale(v: unknown): v is Locale {
  return v === 'en' || v === 'es' || v === 'de'
}

/** A present but unsupported URL locale explicitly falls back to English. */
export function getUrlLocale(): Locale | null {
  if (typeof window === 'undefined') return null
  const value = new URLSearchParams(window.location.search).get('lang')
  if (value === null) return null
  return isLocale(value) ? value : 'en'
}

/** 切换语言时保留当前路径、其他 query 与 hash,不新增浏览器历史记录。 */
export function writeLocaleToUrl(locale: Locale): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  url.searchParams.set('lang', locale)
  window.history.replaceState(
    window.history.state,
    '',
    `${url.pathname}${url.search}${url.hash}`,
  )
}

export interface Dict {
  // Header 导航
  navAllTools: string
  toolsDirHeroBody: string // /tools 目录页 hero 说明(含 {count})
  toolsDirCta: string // "search from the home page" 链接文案
  toolsDirCategoriesAria: string // 目录页分类导航的 aria-label
  toolsDirSeoTitle: string // 目录页底部 SEO 标题
  toolsDirSeoP1: string
  toolsDirSeoP2: string
  navAbout: string
  navBlog: string
  navContact: string
  // 首页 Hero
  heroBadge: string // "{count} Free Online Tools" 中的 "{count}"
  heroTitle1: string // "Free Online Tools" 部分(被 {count} 替换)
  heroTitle2: string // "That Just Work"
  heroSubtitle: string
  heroOfflineBadge: string // PWA/隐私卖点徽章 "⚡ Tools Run In-Browser & Work Offline"
  heroMultilingualBadge: string // 多语卖点徽章 "🌐 Available in 3 Languages: EN | Español | Deutsch"
  heroCtaExplore: string // Hero 快捷操作栏主 CTA "Explore {count}+ Free Tools"
  // 搜索 & 筛选
  searchPlaceholder: string
  heroSearchLabel: string // 首页 Hero 主搜索框 aria-label "Search tools"
  heroSearchResults: string // Hero 搜索实时匹配数 "{count} tools found"
  heroSearchLoading: string // Hero 搜索索引按需加载状态
  heroSearchViewResults: string // Hero 搜索"查看结果"按钮 "View results"
  categoryAll: string
  showingAll: string // "Showing all {count} tools"
  showingFiltered: string // "{filtered} of {total} tools"
  noResults: string
  noResultsHint: string
  clearSearch: string
  // 首页置顶热门工具区
  featuredTitle: string // "Popular Tools"
  featuredBadgePopular: string // 卡片 Badge,热门工具,如 "POPULAR"
  featuredBadgeNew: string // 卡片 Badge,新工具,如 "NEW"
  // 工具卡片标记
  badgePro: string
  badgeFree: string
  // Footer 法律链接
  footerAbout: string
  footerContact: string
  footerPrivacy: string
  footerTerms: string
  footerTagline: string
  footerRights: string // "tools and counting. All rights reserved."
  footerMore: string // "+N more" (分类下展示超出 6 个时的"更多"链接)
  // Footer 访客计数器(SiteStats,数据来自 /api/stats 的 D1 统计)
  statsTotalVisits: string // "Total visits"(累计 PV)
  statsTodayVisits: string // "Today"(今日 PV)
  statsTodayVisitors: string // "Visitors today"(今日 UV)
  statsAriaLabel: string // 无障碍标签 "Site visitor statistics"
  // 工具页通用
  toolHome: string
  toolResult: string
  toolCopy: string
  toolCopied: string
  // 工具页:加载示例 / 导出结果
  toolLoadSample: string
  toolSampleOverwrite: string // "Overwrite inputs?" confirm state
  toolSampleLoaded: string
  toolLoadSampleTitle: string // "Auto-fill a realistic example"(按钮 title 提示)
  toolCopySummary: string
  // 结果区分享链接按钮 + 成功态
  shareLink: string // "Share Link"
  linkCopied: string // "Link copied!"
  // 结果区「下一步」工作流推荐标题
  nextStepsTitle: string // "Next Steps"
  // 星标徽章:评分数量(含 {count})
  ratingRatings: string // "{count}+ ratings"
  toolDownload: string
  toolDownloaded: string
  // 结果区「打印报告」按钮 + 打印抬头
  toolPrintReport: string // "Print Report"
  printReportGenerated: string // 抬头日期行前缀 "Generated"
  // 计算历史抽屉 + 草稿恢复(本地留存引擎)
  historyButton: string // "History" 操作栏按钮
  historyTitle: string // 抽屉标题 "Calculation History"
  historyEmpty: string // 无记录时的空态文案
  historyClear: string // "Clear history"
  historyClearHoldHint: string // Hold-to-confirm 按钮的说明 "Press and hold to clear"
  historyClearKeepHolding: string // 短按时提示 "Keep holding to clear"
  historyClearPressAgain: string // 读屏/辅助点击二次确认 "Press again to clear"
  historyCleared: string // 清空完成播报 "History cleared"
  historyExportCsv: string // "Export CSV"
  historyPrivate: string // 隐私承诺声明
  historyLoadHint: string // "Click a record to reload its inputs"
  draftRestored: string // "Draft restored" 草稿回填提示
  // 工具页相关工具内链
  relatedTitle: string
  relatedSubtitle: string
  // 首页"最近使用 / 我的收藏"动态区块
  recentTitle: string
  recentSubtitle: string
  // 首页 Workspace 仪表盘(Hero 状态行 / 价值徽章)
  workspaceEyebrow: string // "Workspace / Developer & Creator Toolhub" 眉头等宽行
  workspaceStatus: string // 状态指示 "LOCAL COMPUTE ENGINE · NO ACCOUNT REQUIRED"
  workspaceBadgeEngines: string // "{count} Utility Engines"
  workspaceBadgeInstant: string // "Instant Local Compute"
  workspaceBadgeZeroLogs: string // 历史 key 名(调用方多处引用);文案只描述浏览器本地处理
  // 首页 Quick Access 面板(Pinned + Recent)
  workspaceQuickAccess: string // 面板标题 "Quick Access"
  workspacePinnedTitle: string // "Pinned Tools"
  workspacePinnedEmpty: string // 空态引导文案
  workspaceRecentTitle: string // "Recent"
  workspaceRecentClear: string // "Clear recent"
  workspacePin: string // 图钉 aria:"Pin to workspace"
  workspaceUnpin: string // "Unpin"
  // 首页 Scratchpad 随手记
  scratchpadTitle: string
  scratchpadSubtitle: string
  scratchpadUndo: string
  scratchpadUnsaved: string
  scratchpadSaveWarning: string
  scratchpadCopyError: string
  scratchpadPlaceholder: string
  scratchpadClear: string
  scratchpadStats: string // "{words} words · {chars} chars"
  scratchpadSaved: string // 自动保存指示 "Saved"
  // Scratchpad 快捷工具栏
  scratchpadFormatJson: string // "Format JSON"
  scratchpadB64Enc: string // "Base64 Enc"
  scratchpadB64Dec: string // "Base64 Dec"
  scratchpadUpper: string // "UPPER"
  scratchpadLower: string // "lower"
  scratchpadTrim: string // "Trim"
  scratchpadErrorJson: string // 非法 JSON 错误提示
  scratchpadErrorBase64: string // 非法 Base64 错误提示
  // 首页 Workspace 分类 Tabs(固定 6 个;All 复用 categoryAll)
  workspaceTabDeveloper: string
  workspaceTabDesign: string
  workspaceTabText: string
  workspaceTabConverters: string
  workspaceTabUtilities: string
  // 首页主题 Hub(6 大主题卡:标题 / 副标语 / CTA)
  hubTitleAI: string
  hubTitleDeveloper: string
  hubTitleDesign: string
  hubTitleText: string
  hubTitleFinance: string
  hubTitleConverters: string
  hubTitleUtilities: string
  hubTaglineAI: string
  hubTaglineDeveloper: string
  hubTaglineDesign: string
  hubTaglineText: string
  hubTaglineFinance: string
  hubTaglineConverters: string
  hubTaglineUtilities: string
  hubExploreAll: string // "Explore all {count} tools"
  hubShowAll: string // "Show all {count} tools" (expands the theme in place on the homepage)
  toolsCount: string // 主题头 "{count} tools"
  hubBackToThemes: string // 从主题过滤视图返回总览 "All themes"
  // 工作台折叠抽屉(Quick Access + Scratchpad 容器)
  workspaceDrawerSubtitle: string // 折叠条副标题 "Pinned tools, recents & scratchpad"
  // 首页底部玻璃目录(HomeSitemap)
  sitemapDirectory: string // "Directory" 栏标题
  // 广告位占位标识
  adLabel: string
  // 主题切换 aria
  themeToggle: string
  themeLight: string
  themeDark: string
  // 语言切换 aria
  languageToggle: string
  // 移动端菜单抽屉 aria(Header)
  menuToggle: string // "Toggle menu"
  menuClose: string // "Close menu"
  menuLabel: string // "Menu"(抽屉 dialog aria-label)
  // 全局搜索弹窗(Cmd/Ctrl+K)
  searchOpen: string // 打开搜索(aria-label / title)
  searchPaletteTitle: string // 弹窗 aria-label
  searchPalettePlaceholder: string // 输入框 placeholder
  searchPaletteHint: string // 底部提示 "{count} tools"
  searchNoResults: string // 无结果
  searchEmptyQueryEcho: string // 空结果回显搜索词
  searchEmptyClear: string // 空结果-清除搜索
  searchEmptyBrowse: string // 空结果-浏览全部工具
  searchEmptyHint: string // 空结果-搜索建议
  searchClose: string // 关闭(aria-label)
  // 底部键盘提示
  searchKbdSelect: string // "select"
  searchKbdMove: string // "navigate"
  searchKbdClose: string // "close"
  // 404 页面(app/not-found.tsx)
  notFoundTitle: string // "Page not found"
  notFoundBody: string // 说明 + 引导看热门工具
  notFoundBack: string // "← Back to all tools" 按钮
  // 错误边界 & 全局 Loading(app/error.tsx / app/loading.tsx)
  errorTitle: string // "Something went wrong"
  errorBody: string // 说明 + 引导
  errorRetry: string // "Try again"
  errorHome: string // "Back to home"
  skipToContent: string // "Skip to content"
  errorDigest: string // 引导用户反馈时附带 digest 错误代码(含 {digest} 占位)
  loading: string // "Loading…"
  // Cookie 同意横幅
  cookieAriaLabel: string // dialog aria-label
  cookieBody: string // 横幅正文(含占位 {privacy} 用于插入隐私政策链接)
  cookiePrivacyLink: string // "Privacy Policy" 链接锚文本
  cookieAcceptAll: string // "Accept all"
  cookieNecessaryOnly: string // "Necessary only"
  cookieDismiss: string // "Dismiss"(仅必要并关闭横幅)
  // 博客索引页(/blog/)
  blogIndexTitle: string // 页面 H1
  blogIndexSubtitle: string // 副标题
  blogReadMore: string // "Read more →"
  blogReadTime: string // "{time} read"(文章列表卡片用)
  blogIndexEmpty: string // "No posts yet — check back soon."
  blogCtaBody: string // 底部" Prefer doing over reading?" 段
  blogCtaExplore: string // "Explore all tools"
  blogCtaAbout: string // "About {site}"
  // 博客文章底部工具箱推荐 Banner(BlogToolsBanner)
  blogBannerEyebrow: string // "Try the toolbox"
  blogBannerTitle: string // "Featured tools, free and in-browser"
  blogBannerBody: string
  blogBannerBrowse: string // "Browse all {count} tools"
  // 博客文章页页框文案(标题数据在 lib/i18n/blog-articles.ts 的 ArticleContent)
  blogBackToSite: string // "Back to {site}"(文章页返回首页按钮)
  blogArticleReadTime: string // "{count} min read"(文章页阅读时长,按 locale 格式化)
  // 首页底部 SEO 文案区(Why Use / Browse / Popular 三段)
  seoWhyTitle: string
  seoWhyBody1: string
  seoWhyPrivacy: string // <strong>Privacy by design.</strong>
  seoWhyPrivacyBody: string
  seoWhyInstant: string // <strong>Instant results.</strong>
  seoWhyInstantBody: string
  seoWhyNoFriction: string // <strong>No friction.</strong>
  seoWhyNoFrictionBody: string
  seoWhyBody2: string // 结尾段(含 {count})
  seoBrowseTitle: string
  seoBrowseBody: string // 含 {fullDir} 内链 + {count}
  seoBrowseFullDir: string // 内链锚文本 "full tools directory"
  seoBrowseCountSuffix: string // "({count} tools)" 列表项后缀
  seoPopularTitle: string
  seoPopularBody: string
  // ── 姊妹站 WhatIf 横幅(whatif.axtrivc.com 投资回放动画) ──
  whatifTitle: string
  whatifBody: string
  whatifCta: string
  // ── 首页 Bento 活工具矩阵(LiveBento)──
  bentoTitle: string
  bentoSubtitle: string
  bentoPercentTitle: string
  bentoPercentOf: string // "What is"
  bentoPercentIs: string // "{a}% of {b} is"
  bentoPercentResultLabel: string
  bentoConverterTitle: string
  bentoConverterSwap: string
  bentoMortgageTitle: string
  bentoMortgageMonthly: string
  bentoMortgageDemo: string
  bentoMortgageParams: string
  bentoVisitorsTitle: string
  bentoVisitorsToday: string
  bentoVisitorsTotal: string
  bentoTodayTitle: string
  bentoTodayWeekN: string // "Week {n}"
  bentoTodayDaysLeft: string // "{n} days left in {y}"
  bentoOpenTool: string
  searchQuickAnswer: string
  shareResult: string
  shareCopied: string
  searchMatchesCount: string
  // ── 工具页共享组件本地化(FavoriteButton / VisibleFaqs / EmbedTool /
  //    Disclaimer / FormulaSection / makeTextTool 等共享 chrome) ──
  // FavoriteButton
  favSave: string // "Save"
  favSaved: string // "Saved"
  favAddAria: string // "Add {name} to favorites"
  favRemoveAria: string // "Remove {name} from favorites"
  favSaveTitle: string // "Save to favorites"
  favSavedTitle: string // "Saved to favorites"
  // VisibleFaqs
  faqsTitle: string // "Frequently Asked Questions"
  // EmbedTool
  embedTitle: string // "Embed this free tool on your blog"
  embedSubtitle: string // "copy & paste, no attribution required"
  embedBody: string // "Paste this HTML anywhere on your site to embed the {name}. ..."
  embedCopyLabel: string // "Copy embed code"
  // Disclaimer(金融/健康)
  disclaimerFinance: string
  disclaimerHealth: string
  // FormulaSection
  formulaTitle: string // "Formula & How It Works"
  formulaIntro: string // "The {name} is based on the following formula:"
  formulaVariables: string // "Variables" label for the symbol table
  formulaExample: string // "Worked example" label for the step-by-step calc
  // makeTextTool 工厂 chrome(覆盖 ~28 个文本工具)
  textToolClear: string // "Clear"
  textToolInputPlaceholder: string // "Type or paste your text here..."
  textToolResultPlaceholder: string // "Result will appear here..."
  textToolChars: string // "{count} characters"
  textToolWords: string // "{count} words"
  textToolLines: string // "{count} lines"
  textToolReading: string // "{time} read"
  textToolCharsLabel: string // "characters"
  textToolWordsLabel: string // "words"
  textToolLinesLabel: string // "lines"
  textToolReadingLabel: string // "read time"
  textToolInputLen: string // "Input length"
  textToolOutputLen: string // "Output length"
}

const en: Dict = {
  navAllTools: 'All Tools',
  toolsDirHeroBody: "{count} free online tools across finance, math, health, unit conversion, text, and developer utilities. Pick a category below or filter by name.",
  toolsDirCta: "search from the home page",
  toolsDirCategoriesAria: "Tool categories",
  toolsDirSeoTitle: "One Toolbox for Everyday Tasks",
  toolsDirSeoP1: "Instead of hunting down a different website for every small job, ToolHub puts the utilities you reach for most in one place. Need to convert kilograms to pounds, calculate a mortgage payment, format a JSON payload, or generate a strong password? It is all here, and it all runs locally in your browser.",
  toolsDirSeoP2: "Every tool on this page is free with no signup. Calculations run locally in your browser. Tools with shareable links may place settings in the URL, so review the privacy policy before sharing sensitive values. Bookmark this page — we add new tools regularly based on what readers actually search for.",
  navAbout: 'About',
  navBlog: 'Blog',
  navContact: 'Contact',
  heroBadge: '{count}',
  heroTitle1: 'Free Online Tools',
  heroTitle2: 'That Just Work',
  heroSubtitle:
    'Fast, privacy-friendly utilities for developers, students, and everyday tasks. Calculations run in your browser, with no signup required.',
  heroOfflineBadge: '⚡ Tools Run In-Browser & Work Offline',
  heroCtaExplore: 'Explore {count}+ Free Tools',
  searchPlaceholder: 'Search {count} tools...',
  heroSearchLabel: 'Search tools',
  heroSearchResults: '{count} tools found',
  heroSearchLoading: 'Searching tools…',
  heroSearchViewResults: 'View results',
  categoryAll: 'All',
  showingAll: 'Showing all {count} tools',
  showingFiltered: '{filtered} of {total} tools',
  noResults: 'No tools match "{query}".',
  noResultsHint: 'Clear search',
  clearSearch: 'Clear search',
  featuredTitle: 'Popular Tools',
  featuredBadgePopular: 'POPULAR',
  featuredBadgeNew: 'NEW',
  badgePro: 'Pro',
  badgeFree: 'Free',
  footerAbout: 'About',
  footerContact: 'Contact',
  footerPrivacy: 'Privacy',
  footerTerms: 'Terms',
  footerTagline:
    'Free, fast, and privacy-friendly online tools. Calculations run in your browser, with no account required.',
  footerRights: 'tools and counting. All rights reserved.',
  footerMore: '+{count} more',
  statsTotalVisits: 'Total visits',
  statsTodayVisits: 'Pageviews today',
  statsTodayVisitors: 'Visitors today',
  statsAriaLabel: 'Site visitor statistics',
  toolHome: 'Home',
  toolResult: 'Result',
  toolCopy: 'Copy',
  toolCopied: '✓ Copied',
  toolLoadSample: 'Load Sample',
  toolSampleOverwrite: 'Overwrite inputs?',
  toolSampleLoaded: '✓ Sample loaded',
  toolLoadSampleTitle: 'Auto-fill a realistic example',
  toolCopySummary: 'Copy Summary',
  shareLink: 'Share Link',
  linkCopied: 'Link copied!',
  nextStepsTitle: 'Next Steps',
  ratingRatings: '{count}+ ratings',
  toolDownload: 'Download',
  toolDownloaded: '✓ Downloaded',
  toolPrintReport: 'Print Report',
  printReportGenerated: 'Generated',
  historyButton: 'History',
  historyTitle: 'Calculation History',
  historyEmpty: 'No calculations yet — complete a calculation and it will appear here automatically.',
  historyClear: 'Clear history',
  historyClearHoldHint: 'Press and hold to clear all history',
  historyClearKeepHolding: 'Keep holding to clear',
  historyClearPressAgain: 'Press again to clear',
  historyCleared: 'History cleared',
  historyExportCsv: 'Export CSV',
  historyPrivate: '🔒 100% Private — Stored locally on your device only',
  historyLoadHint: 'Click a record to reload its inputs',
  draftRestored: 'Draft restored',
  relatedTitle: 'Related Tools',
  relatedSubtitle: 'More tools you might find useful',
  recentTitle: 'Recently Used & Favorites',
  recentSubtitle: 'Pick up right where you left off',
  // Workspace 仪表盘
  workspaceEyebrow: 'Workspace / Developer & Creator Toolhub',
  workspaceStatus: 'LOCAL COMPUTE ENGINE · NO ACCOUNT REQUIRED',
  workspaceBadgeEngines: '{count} Utility Engines',
  workspaceBadgeInstant: 'Instant Local Compute',
  workspaceBadgeZeroLogs: 'Browser-Based Processing',
  workspaceQuickAccess: 'Quick Access',
  workspacePinnedTitle: 'Saved Tools',
  workspacePinnedEmpty: 'Nothing saved yet — use the heart on any tool card to keep it here.',
  workspaceRecentTitle: 'Recent Tools',
  workspaceRecentClear: 'Clear',
  workspacePin: 'Pin to workspace',
  workspaceUnpin: 'Unpin',
  scratchpadTitle: 'Scratchpad & Quick Utility',
  scratchpadSubtitle: 'Auto-saves to your browser — nothing is uploaded.',
  scratchpadPlaceholder: 'Paste JSON, Base64, tokens, or temporary notes here for quick transform...',
  scratchpadClear: 'Clear',
  scratchpadStats: '{words} words · {chars} chars',
  scratchpadSaved: 'Saved',
  scratchpadUndo: 'Undo',
  scratchpadUnsaved: 'Not saved',
  scratchpadSaveWarning: 'Browser storage is unavailable. Copy your notes before leaving this page.',
  scratchpadCopyError: 'Copy failed. Select the text and copy it manually.',
  scratchpadFormatJson: 'Format JSON',
  scratchpadB64Enc: 'Base64 Enc',
  scratchpadB64Dec: 'Base64 Dec',
  scratchpadUpper: 'UPPER',
  scratchpadLower: 'lower',
  scratchpadTrim: 'Trim',
  scratchpadErrorJson: 'invalid JSON',
  scratchpadErrorBase64: 'invalid Base64',
  workspaceTabDeveloper: 'Developer',
  workspaceTabDesign: 'Design & Color',
  workspaceTabText: 'Text & Writing',
  workspaceTabConverters: 'Converters',
  workspaceTabUtilities: 'Utilities',
  hubTitleAI: 'AI & LLM Toolkit',
  hubTitleDeveloper: 'Developer & Code',
  hubTitleDesign: 'Design & CSS Utilities',
  hubTitleText: 'Text & Content Creation',
  hubTitleFinance: 'Finance & SaaS Calculators',
  hubTitleConverters: 'Converters & Formats',
  hubTitleUtilities: 'Utilities & Math',
  hubTaglineAI: 'Estimate token costs, repair JSON output, and build function calls.',
  hubTaglineDeveloper: 'Essential tools for modern devs & API tasks',
  hubTaglineDesign: 'Color, gradients & layout utilities for pixel-perfect UI',
  hubTaglineText: 'Write, count, convert & polish words at speed',
  hubTaglineFinance: 'Loans, mortgages, ROI & pricing math made simple',
  hubTaglineConverters: 'Units, time & number formats — instant conversions',
  hubTaglineUtilities: 'Everyday math, health, time & education helpers',
  hubExploreAll: 'Explore all {count} tools',
  hubShowAll: 'Show all {count} tools',
  toolsCount: '{count} tools',
  hubBackToThemes: 'All themes',
  workspaceDrawerSubtitle: 'Saved tools, recents & scratchpad',
  sitemapDirectory: 'Directory',
  adLabel: 'Advertisement',
  themeToggle: 'Toggle theme',
  themeLight: 'Light',
  themeDark: 'Dark',
  languageToggle: 'Switch language',
  menuToggle: 'Toggle menu',
  menuClose: 'Close menu',
  menuLabel: 'Menu',
  // 全局搜索弹窗(Cmd/Ctrl+K)
  searchOpen: 'Search tools (Ctrl+K)',
  searchPaletteTitle: 'Search tools',
  searchPalettePlaceholder: 'Search tools by name or keyword…',
  searchPaletteHint: '{count} tools',
  searchNoResults: 'No matching tools. Try another keyword.',
  searchEmptyQueryEcho: 'You searched for "{query}"',
  searchEmptyClear: 'Clear search',
  searchEmptyBrowse: 'Browse all tools',
  searchEmptyHint: 'Tips: try fewer or shorter keywords, or search by category name.',
  searchClose: 'Close search',
  searchKbdSelect: 'to select',
  searchKbdMove: 'to navigate',
  searchKbdClose: 'to close',
  // 404 页面
  notFoundTitle: 'Page not found',
  notFoundBody:
    "We couldn't find that page. It may have been moved or never existed. Try one of our popular tools instead:",
  notFoundBack: '← Back to all tools',
  errorTitle: 'Something went wrong',
  errorBody: 'An unexpected error occurred. Please try again, or return to the homepage.',
  errorRetry: 'Try again',
  errorHome: 'Back to home',
  skipToContent: 'Skip to content',
  errorDigest: 'Error code: {digest} — include this code if you report the issue.',
  loading: 'Loading…',
  heroMultilingualBadge: '🌐 Available in 3 Languages: EN | Español | Deutsch',
  // Cookie 同意横幅
  cookieAriaLabel: 'Cookie consent',
  cookieBody: 'We use cookies to keep tools free and improve your experience. By using the site you consent to cookies — see our {privacy}.',
  cookiePrivacyLink: 'Privacy Policy',
  cookieAcceptAll: 'Accept all',
  cookieNecessaryOnly: 'Necessary only',
  cookieDismiss: 'Dismiss',
  // 博客索引页
  blogIndexTitle: 'Blog',
  blogIndexSubtitle: 'Practical guides, worked examples, calculator tutorials, and engineering notes.',
  blogReadMore: 'Read more',
  blogReadTime: '{time} read',
  blogIndexEmpty: 'No posts yet — check back soon.',
  blogCtaBody: 'Prefer doing over reading? Jump straight into the toolbox.',
  blogCtaExplore: 'Explore all tools',
  blogCtaAbout: 'About {site}',
  blogBannerEyebrow: 'Try the toolbox',
  blogBannerTitle: 'Featured tools, free and in-browser',
  blogBannerBody:
    'No signup — every tool below runs entirely in your tab and processes your input locally. Exactly the architecture this post describes.',
  blogBannerBrowse: 'Browse all {count} tools',
  blogBackToSite: 'Back to {site}',
  blogArticleReadTime: '{count} min read',
  // 首页底部 SEO 文案区
  seoWhyTitle: 'Why Use Our Online Tools?',
  seoWhyBody1: 'Most online tools ask you to sign up or upload your files to a server you can\'t audit. We do things differently: every tool here runs entirely in your browser. That means three things for you:',
  seoWhyPrivacy: 'Privacy by design.',
  seoWhyPrivacyBody: ' Your text and files are processed in your browser. Shareable links can place settings in the URL, so avoid sharing sensitive values.',
  seoWhyInstant: 'Instant results.',
  seoWhyInstantBody: ' No round-trip to a server means no waiting. Tools respond as fast as you can type.',
  seoWhyNoFriction: 'No friction.',
  seoWhyNoFrictionBody: ' No account, no paywall, no "upgrade to continue." Open the page and start using it.',
  seoWhyBody2: 'We focus on utilities that solve a single problem well — from calculating loan payments and converting units, to formatting JSON and generating QR codes. With {count} tools across finance, math, health, unit conversion, and developer utilities, there\'s a good chance we have what you need. New tools are added regularly, so bookmark this page.',
  seoBrowseTitle: 'Browse Tools by Category',
  seoBrowseBody: 'Looking for something specific? Jump straight to a category, or open the {fullDir} to search all {count} tools.',
  seoBrowseFullDir: 'full tools directory',
  seoBrowseCountSuffix: '({count} tools)',
  seoPopularTitle: 'Popular Tools',
  seoPopularBody: 'Some of our most-used utilities, good places to start:',
  whatifTitle: 'WhatIf — Investment Replay',
  whatifBody: 'What if you had bought Microsoft in 1996, or Bitcoin in 2013? Pick a stock, a year and an amount, then watch compound growth replay day by day.',
  whatifCta: 'Try the replay →',
  bentoTitle: 'Try a tool right now',
  bentoSubtitle: 'No signup, nothing to install — every tool runs in your browser.',
  bentoPercentTitle: 'Quick percentage',
  bentoPercentOf: 'What is',
  bentoPercentIs: '% of',
  bentoPercentResultLabel: 'Answer',
  bentoConverterTitle: 'cm ↔ in',
  bentoConverterSwap: 'Swap units',
  bentoMortgageTitle: 'Mortgage payment',
  bentoMortgageMonthly: 'per month',
  bentoMortgageDemo: 'watching a live example',
  bentoMortgageParams: '$400,000 · 20% down · 30 yrs',
  bentoVisitorsTitle: 'Live visitors',
  bentoVisitorsToday: 'today',
  bentoVisitorsTotal: 'all-time visits',
  bentoTodayTitle: 'Today',
  bentoTodayWeekN: 'Week {n} of the year',
  bentoTodayDaysLeft: '{n} days left in {y}',
  bentoOpenTool: 'Open the full tool →',
  searchQuickAnswer: 'Quick answer — press Enter for the full tool',
  shareResult: 'Copy as image',
  shareCopied: 'Copied!',
  searchMatchesCount: '{count} matches',
  // ── 工具页共享组件 chrome ──
  favSave: 'Save',
  favSaved: 'Saved',
  favAddAria: 'Add {name} to favorites',
  favRemoveAria: 'Remove {name} from favorites',
  favSaveTitle: 'Save to favorites',
  favSavedTitle: 'Saved to favorites',
  faqsTitle: 'Frequently Asked Questions',
  embedTitle: 'Embed this free tool on your blog',
  embedSubtitle: 'copy & paste, no attribution required',
  embedBody:
    'Paste this HTML anywhere on your site to embed the {name}. Adjust the height and max-width to fit your layout.',
  embedCopyLabel: 'Copy embed code',
  disclaimerFinance:
    'Disclaimer: This calculator is for informational and educational purposes only and does not constitute financial, investment, or legal advice. Calculated results are estimates based on the inputs you provide; actual figures may vary. Always consult a qualified professional before making financial decisions.',
  disclaimerHealth:
    'Disclaimer: This tool is for educational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Results are estimates and should be discussed with a qualified healthcare provider before making health-related decisions.',
  formulaTitle: 'Formula & How It Works',
  formulaIntro: 'The {name} is based on the following formula:',
  formulaVariables: 'Variables',
  formulaExample: 'Worked example',
  textToolClear: 'Clear',
  textToolInputPlaceholder: 'Type or paste your text here...',
  textToolResultPlaceholder: 'Result will appear here...',
  textToolChars: '{count} characters',
  textToolWords: '{count} words',
  textToolLines: '{count} lines',
  textToolReading: '{time} read',
  textToolCharsLabel: 'characters',
  textToolWordsLabel: 'words',
  textToolLinesLabel: 'lines',
  textToolReadingLabel: 'read time',
  textToolInputLen: 'Input length',
  textToolOutputLen: 'Output length',
}






const dicts: Partial<Record<Locale, Dict>> = { en }

// ─────────────────────────────────────────────────────────────────────────────
// 分类标签本地化(11 个英文分类键 → 3 语映射)
//
// tools.ts 的 category 字段始终是英文键(如 'Finance Calculators'),用作 i18n key。
// tc() 取不到映射时回退到原英文键,保证永不破图。
// ─────────────────────────────────────────────────────────────────────────────

export type CategoryKey =
  | 'Finance Calculators'
  | 'Developer Tools'
  | 'Text Tools'
  | 'Unit Converters'
  | 'Math Calculators'
  | 'Health Calculators'
  | 'Education Calculators'
  | 'Time Calculators'
  | 'Web Design Tools'
  | 'Business Tools'
  | 'Security Tools'
  | 'AI Tools'
  | 'Game Tools'
  | 'Pet Tools'
  | 'Home Calculators'
  | 'Audio & Speech Tools'
  | 'Electronics Tools'
  | 'Weather & Climate Tools'
  | 'PDF Tools'

const categoryDicts: Record<Locale, Partial<Record<CategoryKey, string>>> = {
  en: {},

  es: {
    'Finance Calculators': 'Calculadoras financieras',
    'Developer Tools': 'Herramientas para desarrolladores',
    'Text Tools': 'Herramientas de texto',
    'Unit Converters': 'Conversores de unidades',
    'Math Calculators': 'Calculadoras matemáticas',
    'Health Calculators': 'Calculadoras de salud',
    'Education Calculators': 'Calculadoras educativas',
    'Time Calculators': 'Calculadoras de tiempo',
    'Web Design Tools': 'Herramientas de diseño web',
    'Business Tools': 'Herramientas de negocios',
    'Security Tools': 'Herramientas de seguridad',
    'AI Tools': 'Herramientas de IA',
    'Game Tools': 'Juegos',
    'Pet Tools': 'Mascotas',
    'Home Calculators': 'Calculadoras del hogar',
    'Audio & Speech Tools': 'Herramientas de audio y voz',
    'Electronics Tools': 'Electrónica',
    'Weather & Climate Tools': 'Clima y meteorología',
    'PDF Tools': 'Herramientas PDF',
  },
  de: {
    'Finance Calculators': 'Finanzrechner',
    'Developer Tools': 'Entwickler-Werkzeuge',
    'Text Tools': 'Text-Werkzeuge',
    'Unit Converters': 'Einheiten-Umrechner',
    'Math Calculators': 'Mathe-Rechner',
    'Health Calculators': 'Gesundheitsrechner',
    'Education Calculators': 'Bildungsrechner',
    'Time Calculators': 'Zeitrechner',
    'Web Design Tools': 'Webdesign-Werkzeuge',
    'Business Tools': 'Business-Werkzeuge',
    'Security Tools': 'Sicherheits-Werkzeuge',
    'AI Tools': 'KI-Tools',
    'Game Tools': 'Spiele',
    'Pet Tools': 'Haustiere',
    'Home Calculators': 'Haushaltsrechner',
    'Audio & Speech Tools': 'Audio- und Sprach-Tools',
    'Electronics Tools': 'Elektronik',
    'Weather & Climate Tools': 'Wetter und Klima',
    'PDF Tools': 'PDF-Werkzeuge',
  },
}

/** 简单模板替换:支持 {count} {total} {filtered} {query} */
export function t(locale: Locale, key: keyof Dict, vars?: Record<string, string | number>): string {
  let str = dicts[locale]?.[key] ?? en[key] ?? String(key)
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      // 用 split/join 全量替换(等效 replaceAll,但兼容 ES2021 之前的老浏览器),
      // 支持同一变量在模板里多次出现(否则只替第一个)
      str = str.split(`{${k}}`).join(String(v))
    }
  }
  return str
}

/**
 * 取分类本地化文案。tools.ts 的 category 字段是英文键(如 'Finance Calculators'),
 * 英文本身无需翻译,其它语种查表;查不到回退到原英文键,永不破图。
 */
export function tc(locale: Locale, categoryKey: string): string {
  if (locale === 'en') return categoryKey
  const map = categoryDicts[locale]
  return (map?.[categoryKey as CategoryKey]) ?? categoryKey
}

// ─────────────────────────────────────────────────────────────────────────────
// 工具卡片文案本地化(name + shortIntro)
//
// 翻译文件:lib/i18n/tools.<locale>.ts,Record<slug, { name, shortIntro }>
// 缺失某 slug 时 → 回退到 tool.name / tool.shortIntro(英文原值)。
// ─────────────────────────────────────────────────────────────────────────────

export interface ToolI18nEntry {
  name: string
  shortIntro: string
}
type ToolI18nMap = Record<string, ToolI18nEntry>

const toolI18nMaps: Partial<Record<Locale, ToolI18nMap>> = {}

export async function loadLocale(locale: Locale) {
  if (locale === 'en' || toolI18nMaps[locale]) return
  if (locale === 'es') {
    const [ui, tools] = await Promise.all([import('./i18n/interface.es'), import('./i18n/tools.es')])
    dicts.es = ui.es
    toolI18nMaps.es = tools.esTools
  } else {
    const [ui, tools] = await Promise.all([import('./i18n/interface.de'), import('./i18n/tools.de')])
    dicts.de = ui.de
    toolI18nMaps.de = tools.deTools
  }
}

/** 取工具本地化名(回退到英文原值) */
export function getToolName(locale: Locale, slug: string, fallback: string): string {
  if (locale === 'en') return fallback
  return toolI18nMaps[locale]?.[slug]?.name ?? fallback
}

/** 取工具本地化简介(回退到英文原值) */
export function getToolShortIntro(locale: Locale, slug: string, fallback: string): string {
  if (locale === 'en') return fallback
  return toolI18nMaps[locale]?.[slug]?.shortIntro ?? fallback
}
