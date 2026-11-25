import {
  howIBuiltToolHubArticle,
  type ArticleContent,
} from './i18n/blog-articles'
import { mortgageLoanCalculatorsArticle } from './i18n/blog-article-finance'
import { mortgagePitiGuideArticle } from './i18n/blog-article-mortgage-piti'
import { cashAllocationGuideArticle } from './i18n/blog-article-cash-allocation'
import { firePlaybookArticle } from './i18n/blog-article-fire-playbook'
import { saasEconomicsArticle } from './i18n/blog-article-saas-economics'
import { webCryptoGuideArticle } from './i18n/blog-article-web-crypto'
import { metabolismGuideArticle } from './i18n/blog-article-metabolism'
import { llmPricingGuideArticle } from './i18n/blog-article-llm-pricing'
import { pricingMathArticle } from './i18n/blog-article-pricing-math'
import { canineNutritionArticle } from './i18n/blog-article-canine-nutrition'
import { renovationMathArticle } from './i18n/blog-article-renovation-math'
import { payoffBox, carTerms, ratePoint } from './i18n/blog-article-loan-examples'
import type { Locale } from './i18n'

const ARTICLES: Record<string, Record<Locale, ArticleContent>> = {
  'reading-the-36-month-payoff-box': payoffBox,
  '36-48-or-60-months-on-the-same-car-loan': carTerms,
  'what-one-rate-point-does-to-a-loan': ratePoint,
  'how-i-built-toolhub': howIBuiltToolHubArticle,
  'mortgage-loan-calculators': mortgageLoanCalculatorsArticle,
  // ── Pillar 集群(2026-09-05 批次)──
  'mortgage-piti-and-amortization-guide': mortgagePitiGuideArticle,
  'hysa-vs-cd-wealth-building-guide': cashAllocationGuideArticle,
  'fire-movement-retire-early-playbook': firePlaybookArticle,
  'saas-unit-economics-cac-ltv-churn': saasEconomicsArticle,
  'client-side-cryptography-web-crypto-guide': webCryptoGuideArticle,
  'metabolism-fasting-and-calorie-deficit': metabolismGuideArticle,
  'llm-api-pricing-and-tokenomics': llmPricingGuideArticle,
  'pricing-strategies-margin-vs-markup': pricingMathArticle,
  'canine-nutrition-and-calorie-guide': canineNutritionArticle,
  'home-flooring-and-renovation-math': renovationMathArticle,
}

export function getArticleContent(slug: string) {
  return ARTICLES[slug]
}
