'use client'
import { useEffect } from 'react'
import { remember, type Hit } from '@/lib/recent'

export function Seen({ id, title, label, cover }: Hit) {
  useEffect(() => remember({ id, title, label, cover }), [id, title, label, cover])
  return null
}
