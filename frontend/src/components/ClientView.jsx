import { useEffect, useState } from 'react'
import { MessageCircle, Pencil, Phone, Plus, Trash2 } from 'lucide-react'
import { useActions } from '../lib/actions'
import { useFetch } from '../lib/hooks'
import { clientName, fmtDate, freqLabel, money } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { Timeline } from './forms'
import LedgerView from './LedgerView'
import PaymentList from './PaymentList'
import { Badge, Button, Empty, ErrorBox, Figures, Menu, Row, RowList, Spinner, StatusBadge, Tabs, buttonClass } from './ui'

/** Everything about one client. Used both in the side panel and on the client's own page. */
export default function ClientView({ id, onLoad, onGone }) {
  const { open } = useActions()
  const { data, loading, error, reload } = useFetch(`/clients/${id}`)
  const [tab, setTab] = useState('due')
  useEffect(() => { if (data) onLoad?.(data.client) /* eslint-disable-next-line */ }, [data])

  if (error?.status === 404) return <Empty title="This client was deleted" />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  if (loading && !data) return <Spinner />

  const { client: c, payments, totals } = data
  const withClient = payments.map((p) => ({ ...p, client: c }))
  const due = withClient.filter((p) => p.status === 'pending').reverse() // oldest first
  const history = withClient.filter((p) => p.status !== 'pending')
  const pick = (t) => () => setTab(t)

  return (
    <div className="pb-6">
      <div className="px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
          {c.business_name && <span>{c.name}</span>}
          <span>{c.mobile}</span>
          {c.email && <span className="truncate">{c.email}</span>}
          {c.category && <Badge>{tr(c.category)}</Badge>}
          {!c.is_active && <Badge tone="amber">{tr('Inactive')}</Badge>}
        </div>
        {c.address && <p className="mt-1 text-sm text-slate-600">{c.address}</p>}
        {c.notes && <p className="mt-2 text-sm text-slate-600">{c.notes}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {due.length > 0 && <Button onClick={() => (due.length === 1 ? open('receive', { payment: due[0] }) : setTab('due'))}>Receive payment</Button>}
          <Button variant="secondary" icon={MessageCircle} onClick={() => open('whatsapp', { clientId: c.id })}>Statement</Button>
          <a href={`tel:${c.mobile}`} className={buttonClass('secondary')}><Phone className="size-4" />{tr('Call')}</a>
          <Menu items={[
            { label: 'Edit client', icon: Pencil, onClick: () => open('client', { client: c }) },
            { label: 'New work', icon: Plus, onClick: () => open('newWork', { defaults: { client_id: c.id } }) },
            { label: 'Bill for one-time work', icon: Plus, onClick: () => open('bill', { clientId: c.id }) },
            { label: 'Delete client', icon: Trash2, danger: true, onClick: () => open('deleteClient', { client: c, onDone: onGone }) },
          ]} />
        </div>
      </div>

      <div className="px-4 sm:px-5">
        <Figures items={[
          { label: 'Paid so far', value: money(totals.revenue), note: totals.first_payment_date ? tr('since {date}', { date: fmtDate(totals.first_payment_date) }) : undefined, tone: 'green', onClick: pick('history') },
          { label: 'Still to pay', value: money(totals.pending), onClick: pick('due') },
          { label: 'Late', value: money(totals.overdue), tone: totals.overdue > 0 ? 'red' : undefined, onClick: pick('due') },
        ]} />
        <div className="mt-4"><Tabs value={tab} onChange={setTab} tabs={[
          { value: 'due', label: 'Unpaid', count: due.length }, { value: 'history', label: 'History', count: history.length }, { value: 'ledger', label: 'Ledger' },
          { value: 'services', label: 'Services', count: c.subscriptions.length }, { value: 'work', label: 'Work', count: c.activities.length },
        ]} /></div>
      </div>

      {tab === 'due' && (due.length ? <PaymentList payments={due} showClient={false} /> : <Empty title="Nothing to pay" action={<Button variant="secondary" onClick={() => open('bill', { clientId: c.id })}>Bill for one-time work</Button>} />)}
      {tab === 'history' && (history.length ? <PaymentList payments={history} showClient={false} /> : <Empty title="No payments yet" />)}
      {tab === 'ledger' && <LedgerView payments={payments} />}
      {tab === 'services' && (
        <>
          <RowList>
            {c.subscriptions.map((s) => (
              <Row key={s.id} onClick={() => open('subscription', { subscription: s })} hint="Edit service" title={s.title}
                detail={[s.milestones?.length ? tr('{n} instalments', { n: s.milestones.length }) : freqLabel(s.billing_frequency), s.domain, s.end_date && tr('ends {date}', { date: fmtDate(s.end_date) })].filter(Boolean).join(', ')}
                badges={s.status !== 'active' && <StatusBadge status={s.status} />}
                amount={money(s.amount)} amountNote={s.next_due_date ? tr('next due {date}', { date: fmtDate(s.next_due_date) }) : undefined} />
            ))}
          </RowList>
          <div className="px-4 pt-3 sm:px-5"><Button variant="secondary" onClick={() => open('newWork', { defaults: { client_id: c.id } })}>{tr('New work for {name}', { name: clientName(c) })}</Button></div>
        </>
      )}
      {tab === 'work' && (
        <div className="px-4 pt-4 sm:px-5">
          <Button className="mb-5" variant="secondary" onClick={() => open('work', { defaultClientId: c.id })}>Log work</Button>
          {c.activities.length > 0 ? <Timeline items={c.activities} onEdit={(a) => open('work', { activity: a })} onDelete={(a) => open('deleteWork', { activity: a })} /> : <Empty title="No work logged yet" />}
        </div>
      )}
    </div>
  )
}
