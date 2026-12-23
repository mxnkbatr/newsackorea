'use client'
import { useState, useTransition } from 'react'
import type { Result } from '../../actions'

/** A button that runs one action and says what went wrong right beside it. */
export function Act({ run, label, busy, main, ask }: { run: () => Promise<Result>; label: string; busy: string; main?: boolean; ask?: string }) {
  const [wait, start] = useTransition()
  const [error, setError] = useState('')
  const go = () => {
    if (ask && !confirm(ask)) return
    start(async () => {
      const r = await run().catch(() => ({ ok: false as const, error: 'Холболт тасарлаа. Хуудсаа дахин ачаалж шалгана уу.' }))
      setError(r.ok ? '' : r.error)
    })
  }
  return (
    <>
      <button type="button" className={main ? 'btn main' : 'btn'} disabled={wait} onClick={go}>{wait ? busy : label}</button>
      {error && <span role="alert" className="bad">{error}</span>}
    </>
  )
}
