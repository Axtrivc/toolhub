import { LoanArticle, loanArticleMetadata } from '@/components/LoanArticle'

const slug = 'reading-the-36-month-payoff-box'
export const metadata = loanArticleMetadata(slug)

export default function Page() {
  return <LoanArticle slug={slug} sources={[
  {
    "title": "12 CFR §1026.7(b)(12), Regulation Z (CFPB version of April 8, 2026, accessed November 2026)",
    "url": "https://www.consumerfinance.gov/rules-policy/regulations/1026/2026-04-08/7/"
  },
  {
    "title": "12 CFR Part 1026, Appendix M1 (CFPB version of April 8, 2026, accessed November 2026)",
    "url": "https://www.consumerfinance.gov/rules-policy/regulations/1026/2026-04-08/m1/"
  }
]} />
}
