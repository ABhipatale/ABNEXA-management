import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Mail, MapPin, MessageCircle, Pencil, Phone, Plus } from 'lucide-react'
import { api } from '../lib/api'
import { useFetch } from '../lib/hooks'
import { fmtDate, freqLabel, money } from '../lib/format'
import { Badge, Button, Card, CardHeader, ConfirmModal, Empty, ErrorBox, Spinner, StatusBadge, Table, Tabs, Td, Th, useToast } from '../components/ui'
import { ActivityModal, ClientModal, SubscriptionModal, Timeline } from '../components/forms'
import PaymentTable from '../components/PaymentTable'
import WhatsAppModal from '../components/WhatsAppModal'
import LedgerView from '../components/LedgerView'
import NewWorkModal from '../components/NewWork'
import { t } from '../lib/i18n'

export default function ClientProfile() {
  const { id } = useParams()
  const { data, loading, error, reload } = useFetch(`/clients/${id}`)
  const [tab, setTab] = useState('services')
  const [editClient, setEditClient] = useState(false)
  const [sub, setSub] = useState(null)
  const [act, setAct] = useState(null)
  const [delAct, setDelAct] = useState(null)
  const [wa, setWa] = useState(false)
  const [newWork, setNewWork] = useState(false)
  const toast = useToast()
  const nav = useNavigate()

  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} />
  const { client: c, payments, totals } = data

  return (
    <>
      <Link to="/clients" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" /> {t('Clients')}</Link>

      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid size-14 place-items-center rounded-2xl bg-navy text-xl font-semibold text-brand">{(c.business_name || c.name)[0]}</div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight">{c.business_name || c.name}</h1>
                <Badge tone={c.is_active ? 'green' : 'slate'}>{t(c.is_active ? 'Active' : 'Inactive')}</Badge>
              </div>
              <div className="text-sm text-slate-500">{c.business_name ? `${c.name} · ` : ''}{c.category || t('Uncategorised')} · {t('client since {date}', { date: fmtDate(c.registered_on) })}</div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                <a href={`tel:${c.mobile}`} className="inline-flex items-center gap-1.5"><Phone className="size-3.5 text-slate-400" />{c.mobile}</a>
                {c.whatsapp && <a href={`https://wa.me/${c.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5"><MessageCircle className="size-3.5 text-slate-400" />{c.whatsapp}</a>}
                {c.email && <span className="inline-flex items-center gap-1.5"><Mail className="size-3.5 text-slate-400" />{c.email}</span>}
                {c.address && <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5 text-slate-400" />{c.address}</span>}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button icon={Plus} onClick={() => setNewWork(true)}>{t('New work')}</Button>
            <Button variant="secondary" icon={MessageCircle} onClick={() => setWa(true)}>{t('WhatsApp statement')}</Button>
            <Button variant="secondary" icon={Pencil} onClick={() => setEditClient(true)}>{t('Edit')}</Button>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t sm:grid-cols-4 border-slate-100 pt-4">
          {[[t('Revenue'), totals.revenue, 'text-emerald-600'], [t('Remaining'), totals.pending, 'text-amber-600'], [t('Overdue'), totals.overdue, 'text-red-600']].map(([l, v, cls]) => (
            <div key={l}><div className="text-xs text-slate-500">{l}</div><div className={`text-lg font-semibold tabular-nums sm:text-xl ${cls}`}>{money(v)}</div></div>
          ))}
          <div><div className="text-xs text-slate-500">{t('First payment')}</div><div className="text-lg font-semibold sm:text-xl">{totals.first_payment_date ? fmtDate(totals.first_payment_date) : '—'}</div><div className="text-xs text-slate-400">{totals.first_payment_date ? t('received') : totals.first_due_date ? `${t('due')} ${fmtDate(totals.first_due_date)}` : t('none yet')}</div></div>
        </div>
        {c.notes && <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{c.notes}</p>}
      </Card>

      <div className="my-5">
        <Tabs value={tab} onChange={setTab} tabs={[
          { value: 'services', label: t('Services'), count: c.subscriptions.length },
          { value: 'ledger', label: t('Ledger') },
          { value: 'payments', label: t('Payments'), count: payments.length },
          { value: 'work', label: t('Work History'), count: c.activities.length },
        ]} />
      </div>

      {tab === 'services' && (
        <Card>
          <CardHeader title={t('Services')} action={<Button size="sm" icon={Plus} onClick={() => setNewWork(true)}>{t('New work')}</Button>} />
          {c.subscriptions.length === 0 ? <Empty title={t('No services yet')} hint={t('Add their website, app, software or hosting with “New work”.')} action={<Button icon={Plus} onClick={() => setNewWork(true)}>{t('New work')}</Button>} /> : (
            <Table>
              <thead className="mt-3 border-y border-slate-100 bg-slate-50/60"><tr><Th>{t('Service')}</Th><Th>{t('Billing')}</Th><Th>{t('Next due')}</Th><Th>{t('Status')}</Th><Th>{t('Payment')}</Th><Th /></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {c.subscriptions.map((s) => (
                  <tr key={s.id}>
                    <Td>
                      <div className="font-medium">{s.title}</div>
                      <div className="text-xs text-slate-500">{[s.service?.name, s.domain, s.milestones?.length ? `${s.milestones.length} ${t('Instalments')}` : null].filter(Boolean).join(' · ')}</div>
                    </Td>
                    <Td>{money(s.amount)} <span className="text-slate-500">/ {freqLabel(s.billing_frequency)}</span></Td>
                    <Td>{fmtDate(s.next_due_date)}</Td>
                    <Td><StatusBadge status={s.status} /></Td>
                    <Td><StatusBadge status={s.payment_status} /></Td>
                    <Td className="text-right"><Button size="sm" variant="ghost" icon={Pencil} onClick={() => setSub({ sub: s })}>{t('Edit')}</Button></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      )}

      {tab === 'ledger' && <LedgerView payments={payments} onWhatsApp={() => setWa(true)} />}

      {tab === 'payments' && (
        <Card>
          <CardHeader title={t('Payment history')} />
          {payments.length === 0 ? <Empty title={t('No payments yet')} /> : <div className="mt-3"><PaymentTable payments={payments.map((p) => ({ ...p, client: c }))} showClient={false} onChanged={reload} /></div>}
        </Card>
      )}

      {tab === 'work' && (
        <Card>
          <CardHeader title={t('Service activity timeline')} subtitle={t('Everything done for this client')} action={<Button size="sm" icon={Plus} onClick={() => setAct({})}>{t('Log work')}</Button>} />
          <div className="p-5">
            {c.activities.length === 0 ? <Empty title="No work logged yet" /> : <Timeline items={c.activities} onEdit={(a) => setAct({ a })} onDelete={setDelAct} />}
          </div>
        </Card>
      )}

      <WhatsAppModal clientId={wa ? c.id : null} onClose={() => setWa(false)} />
      <NewWorkModal open={newWork} defaultClientId={c.id} onClose={() => setNewWork(false)} onSaved={reload} />
      <ClientModal open={editClient} client={c} onClose={() => setEditClient(false)} onSaved={reload} />
      <SubscriptionModal open={!!sub} subscription={sub?.sub} defaultClientId={c.id} onClose={() => setSub(null)} onSaved={reload} />
      <ActivityModal open={!!act} activity={act?.a} defaultClientId={c.id} onClose={() => setAct(null)} onSaved={reload} />
      <ConfirmModal open={!!delAct} danger title="Delete work entry?" confirmLabel="Delete" message={delAct?.title} onClose={() => setDelAct(null)}
        onConfirm={async () => { try { await api.del(`/activities/${delAct.id}`); toast('Deleted'); reload() } catch (e) { toast(e.message, 'error') } setDelAct(null) }} />
    </>
  )
}
