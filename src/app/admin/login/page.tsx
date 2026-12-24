import { redirect } from 'next/navigation'
import { Mark } from '@/components/Mark'
import { getStaff } from '@/lib/staff'
import { LoginForm } from './LoginForm'

export default async function Login() {
  if (await getStaff()) redirect('/admin')
  return (
    <main className="login">
      <span className="logo"><Mark className="mark" /></span>
      <h1>Newsac Korea</h1>
      <LoginForm />
    </main>
  )
}
