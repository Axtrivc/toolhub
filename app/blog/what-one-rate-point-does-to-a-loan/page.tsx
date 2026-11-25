import { LoanArticle, loanArticleMetadata } from '@/components/LoanArticle'

const slug = 'what-one-rate-point-does-to-a-loan'
export const metadata = loanArticleMetadata(slug)

export default function Page() {
  return <LoanArticle slug={slug} sources={[
  {
    "title": "CFPB, Comparing auto loan offers (accessed 2026)",
    "url": "https://www.consumerfinance.gov/ask-cfpb/how-do-i-compare-auto-loan-offers-what-should-i-look-at-besides-the-monthly-payment-en-753/"
  }
]} />
}
