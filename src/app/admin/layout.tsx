import type { Metadata } from 'next'
import './admin.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } }

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div lang="mn" className="admin">{children}</div>
}
