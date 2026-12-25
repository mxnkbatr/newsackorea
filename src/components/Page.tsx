'use client'
import { usePathname } from 'next/navigation'
import { ViewTransition } from 'react'

const how = { push: 'push', default: 'none' }

/** On phones a story slides in over the page it was opened from: motion.css */
export function Page({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition key={usePathname()} enter={how} exit={how} default="none">
      <main id="main">{children}</main>
    </ViewTransition>
  )
}
