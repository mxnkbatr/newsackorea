'use client'
import { useActionState } from 'react'
import { signIn } from '../actions'

export function LoginForm() {
  const [error, action, busy] = useActionState(signIn, '')
  return (
    <form action={action}>
      <div className="field"><label htmlFor="email">И-мэйл</label><input id="email" name="email" type="email" autoComplete="username" required /></div>
      <div className="field"><label htmlFor="password">Нууц үг</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
      <button className="btn main" disabled={busy}>{busy ? 'Нэвтэрч байна…' : 'Нэвтрэх'}</button>
      <p role="alert" className="bad">{error}</p>
    </form>
  )
}
