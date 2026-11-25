import { LoanArticle, loanArticleMetadata } from '@/components/LoanArticle'

const slug = 'reading-the-36-month-payoff-box'
export const metadata = loanArticleMetadata(slug)

export default function Page() {
  return <LoanArticle slug={slug} sources={[
  {
    "title": "12 CFR §1026.7(b)(12), Regulation Z (CFPB online edition, accessed 2026)",
    "url": "https://www.consumerfinance.gov/rules-policy/regulations/1026/7/"
  },
  {
    "title": "12 CFR Part 1026, Appendix M1 (CFPB online edition, accessed 2026)",
    "url": "https://www.consumerfinance.gov/rules-policy/regulations/1026/m1/"
  }
]} />
}
