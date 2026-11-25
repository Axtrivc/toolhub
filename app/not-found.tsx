import type { Metadata } from 'next'
import NotFoundPage from '@/components/NotFoundPage'

// Next sets noindex for a missing route. Drop the inherited home canonical and robots.
export const metadata: Metadata = { alternates: null, robots: null }

export default NotFoundPage
