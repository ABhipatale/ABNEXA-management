import { useState } from 'react'
import { Briefcase } from 'lucide-react'
import { useAuth } from '../auth'
import { t as tr } from '../lib/i18n'
import { Button, Card, Input } from '../components/ui'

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
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-lg bg-brand text-white"><Briefcase className="size-[18px]" /></div>
          <span className="text-lg font-semibold">Abnexa</span>
        </div>
        <Card className="space-y-4 p-5 sm:p-6">
          <h1 className="text-xl font-semibold tracking-tight">{tr('Sign in')}</h1>
          {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <Input label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" loading={busy} className="w-full">Sign in</Button>
        </Card>
      </form>
    </main>
  )
}
