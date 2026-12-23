import { useState } from 'react'
import { Briefcase, ShieldCheck } from 'lucide-react'
import { useAuth } from '../auth'
import { Button, Input } from '../components/ui'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(email, password)
    } catch (err) {
      setError(err.errors?.email?.[0] || err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-navy p-12 lg:flex">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative flex items-center gap-2.5 text-white">
          <div className="grid size-9 place-items-center rounded-lg bg-brand text-navy"><Briefcase className="size-5" strokeWidth={2.5} /></div>
          <span className="text-lg font-semibold">Abnexa ServiceHub</span>
        </div>
        <div className="relative">
          <h2 className="max-w-md text-3xl font-semibold leading-tight text-white">Never miss a client payment or renewal again.</h2>
          <p className="mt-3 max-w-md text-slate-400">Clients, subscriptions, recurring payments, work history and automatic reminders on your phone — in one place.</p>
        </div>
        <div className="relative flex items-center gap-2 text-sm text-slate-500"><ShieldCheck className="size-4" /> Private. Single-owner workspace.</div>
      </div>

      <div className="grid place-items-center px-5 py-10">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <div className="mb-2 lg:hidden flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-lg bg-navy text-brand"><Briefcase className="size-5" /></div>
            <span className="font-semibold">Abnexa ServiceHub</span>
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-slate-500">Sign in to manage your business.</p>
          </div>
          {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <Input label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" loading={busy} className="w-full">Sign in</Button>
          <p className="text-center text-xs text-slate-400">Demo: admin@abnexa.test / password</p>
        </form>
      </div>
    </div>
  )
}
