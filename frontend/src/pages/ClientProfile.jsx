import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { clientName } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { Card } from '../components/ui'
import ClientView from '../components/ClientView'

export default function ClientProfile() {
  const { id } = useParams()
  const nav = useNavigate()
  const [name, setName] = useState('')
  return (
    <>
      <Link to="/clients" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"><ArrowLeft className="size-4" /> {tr('Clients')}</Link>
      <h1 className="mb-4 min-h-8 text-2xl font-semibold tracking-tight">{name}</h1>
      <Card className="overflow-hidden"><ClientView key={id} id={id} onLoad={(c) => setName(clientName(c))} onGone={() => nav('/clients')} /></Card>
    </>
  )
}
