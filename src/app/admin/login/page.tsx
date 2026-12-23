import { redirect } from 'next/navigation'
import { Mark } from '@/components/Mark'
import { getStaff } from '@/lib/staff'
import { LoginForm } from './LoginForm'

export default async function Login() {
  if (await getStaff()) redirect('/admin')
  return (
    <main className="login">
      <Mark className="mark" />
      <h1>Newsac Korea Admin</h1>
      <LoginForm />
    </main>
  )
}
