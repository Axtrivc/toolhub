'use client'

import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { useApp } from '@/components/providers/AppProviders'
import { withLocaleHref } from '@/lib/i18n'

type LocaleLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & {
  href: string
  children: ReactNode
}

/** A thin Next Link that follows the locale already resolved by AppProviders. */
export function LocaleLink({ href, ...props }: LocaleLinkProps) {
  const { locale } = useApp()
  return <Link href={withLocaleHref(href, locale)} {...props} />
}
