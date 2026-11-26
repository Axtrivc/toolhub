import { LoanArticle, loanArticleMetadata } from '@/components/LoanArticle'

const slug = '36-48-or-60-months-on-the-same-car-loan'
export const metadata = loanArticleMetadata(slug)

export default function Page() {
  return <LoanArticle slug={slug} sources={[
  {
    "title": "CFPB, Comparing auto loan offers (reviewed January 30, 2024, accessed November 2026)",
    "url": "https://www.consumerfinance.gov/ask-cfpb/how-do-i-compare-auto-loan-offers-what-should-i-look-at-besides-the-monthly-payment-en-753/"
  }
]} />
}
