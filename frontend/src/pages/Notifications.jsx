import { useState } from 'react'
import { Bell, BellOff, BellRing, CalendarClock, Check, CheckCheck, RotateCw, Send } from 'lucide-react'
import { api } from '../lib/api'
import { useFetch } from '../lib/hooks'
import { clientName, fmtDate, fmtDateTime, label, money, relativeDue, todayISO } from '../lib/format'
import { Badge, Button, Card, Empty, ErrorBox, FilterSelect, Input, Modal, PageHeader, Spinner, StatusBadge, Tabs, useToast } from '../components/ui'
import { PayModal } from '../components/forms'

const STAGE = { before_8: '8 days before', before_3: '3 days before', due: 'Due date', overdue: 'Overdue', manual: 'Manual' }

export default function Notifications() {
  const { data, loading, error, reload } = useFetch('/notifications')
  const [tab, setTab] = useState('today')
  const [editing, setEditing] = useState(null)
  const [date, setDate] = useState('')
  const [paying, setPaying] = useState(null)
  const [histType, setHistType] = useState('')
  const [histPage, setHistPage] = useState(1)
  const hist = useFetch(tab === 'history' ? '/notifications/history' : null, { type: histType, page: histPage })
  const toast = useToast()

  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  const act = async (fn, ok) => {
    try { const r = await fn(); if (ok) toast(typeof ok === 'function' ? ok(r) : ok); reload() } catch (e) { toast(e.message, 'error') }
  }
  const sendMsg = (log) => (log.status === 'failed' ? `Failed: ${log.response}` : log.status === 'simulated' ? 'Logged (demo mode — no real SMS)' : 'Reminder sent')

  const ReminderRow = ({ r }) => {
    const p = r.payment
    return (
      <li className="flex flex-wrap items-center gap-3 px-5 py-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-slate-900">{clientName(p.client)}</span>
            <Badge tone="blue">{STAGE[r.stage] || r.stage}</Badge>
            <StatusBadge status={r.status} />
          </div>
          <div className="mt-0.5 text-sm text-slate-500">{p.subscription?.title} · {money(p.amount)} due {fmtDate(p.due_date)} · reminder on {fmtDate(r.remind_on)}{r.sent_at && ` · last sent ${fmtDateTime(r.sent_at)}`}</div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="secondary" icon={Send} onClick={() => act(() => api.post(`/reminders/${r.id}/resend`), sendMsg)}>Resend</Button>
          <Button size="sm" variant="secondary" icon={CalendarClock} onClick={() => { setEditing(r); setDate(r.remind_on) }}>Edit date</Button>
          {r.status !== 'disabled'
            ? <Button size="sm" variant="ghost" icon={BellOff} onClick={() => act(() => api.patch(`/reminders/${r.id}`, { action: 'disable' }), 'Reminder disabled')}>Disable</Button>
            : <Button size="sm" variant="ghost" icon={Bell} onClick={() => act(() => api.patch(`/reminders/${r.id}`, { action: 'enable' }), 'Reminder enabled')}>Enable</Button>}
          <Button size="sm" variant="ghost" icon={Check} onClick={() => act(() => api.patch(`/reminders/${r.id}`, { action: 'complete' }), 'Marked completed')}>Done</Button>
        </div>
      </li>
    )
  }

  const LogRow = ({ l }) => (
    <li className="px-5 py-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-slate-900">{l.title}</span>
        <Badge tone={l.type.includes('overdue') ? 'red' : l.type === 'payment_received' ? 'green' : 'slate'}>{label(l.type)}</Badge>
        {l.channel !== 'system' && <Badge tone={l.status === 'failed' ? 'red' : l.status === 'simulated' ? 'blue' : 'green'}>{label(l.channel)} · {l.status}</Badge>}
        <span className="ml-auto text-xs text-slate-400">{fmtDateTime(l.sent_at)}</span>
      </div>
      <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{l.message}</p>
    </li>
  )

  const list = (items, render, empty) => items.length === 0 ? <Empty icon={BellRing} title={empty} /> : <ul className="divide-y divide-slate-100">{items.map(render)}</ul>

  return (
    <>
      <PageHeader title="Notifications & Reminders" subtitle="Reminders go to your registered mobile number."
        actions={<Button variant="secondary" icon={CheckCheck} onClick={() => act(() => api.post('/notifications/read-all'), 'All marked as read')}>Mark all read</Button>} />
      <div className="mb-4">
        <Tabs value={tab} onChange={setTab} tabs={[
          { value: 'today', label: 'Today', count: data.today.length },
          { value: 'upcoming', label: 'Upcoming', count: data.upcoming.length },
          { value: 'overdue', label: 'Overdue', count: data.overdue.length },
          { value: 'received', label: 'Payments received' },
          { value: 'expiry', label: 'Service expiry' },
          { value: 'weekly', label: 'Weekly summaries' },
          { value: 'monthly', label: 'Monthly summaries' },
          { value: 'history', label: 'History' },
        ]} />
      </div>
      <Card>
        {tab === 'today' && list(data.today, (r) => <ReminderRow key={r.id} r={r} />, 'No reminders for today')}
        {tab === 'upcoming' && list(data.upcoming, (r) => <ReminderRow key={r.id} r={r} />, 'No upcoming reminders')}
        {tab === 'overdue' && list(data.overdue, (p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2"><span className="font-medium text-slate-900">{clientName(p.client)}</span><StatusBadge status="overdue" /></div>
              <div className="mt-0.5 text-sm text-slate-500">{p.subscription?.title} · {money(p.amount)} · due {fmtDate(p.due_date)} (<span className="text-red-600">{relativeDue(p.due_date)}</span>){p.last_reminded_at && ` · last reminder ${fmtDateTime(p.last_reminded_at)}`}</div>
            </div>
            <div className="flex gap-1.5">
              <Button size="sm" variant="secondary" icon={RotateCw} onClick={() => act(() => api.post(`/payments/${p.id}/remind`), sendMsg)}>Resend reminder</Button>
              <Button size="sm" icon={Check} onClick={() => setPaying(p)}>Mark paid</Button>
            </div>
          </li>
        ), 'No overdue payments 🎉')}
        {tab === 'received' && list(data.received, (l) => <LogRow key={l.id} l={l} />, 'No payments received yet')}
        {tab === 'expiry' && list(data.expiry, (l) => <LogRow key={l.id} l={l} />, 'No service expiry notices')}
        {tab === 'weekly' && list(data.weekly, (l) => <LogRow key={l.id} l={l} />, 'No weekly summaries yet — sent every Monday')}
        {tab === 'monthly' && list(data.monthly, (l) => <LogRow key={l.id} l={l} />, 'No monthly summaries yet — sent on the 1st')}
        {tab === 'history' && (
          <>
            <div className="border-b border-slate-100 p-4">
              <FilterSelect value={histType} onChange={(e) => { setHistType(e.target.value); setHistPage(1) }}>
                <option value="">All notifications</option>
                {['payment_reminder', 'overdue_reminder', 'payment_received', 'service_expiry', 'weekly_summary', 'monthly_summary'].map((t) => <option key={t} value={t}>{label(t)}</option>)}
              </FilterSelect>
            </div>
            {hist.loading && !hist.data ? <Spinner /> : list(hist.data?.data || [], (l) => <LogRow key={l.id} l={l} />, 'No notifications logged yet')}
            {hist.data && hist.data.last_page > 1 && (
              <div className="flex justify-end gap-2 border-t border-slate-100 p-3">
                <Button size="sm" variant="secondary" disabled={histPage <= 1} onClick={() => setHistPage(histPage - 1)}>Previous</Button>
                <Button size="sm" variant="secondary" disabled={histPage >= hist.data.last_page} onClick={() => setHistPage(histPage + 1)}>Next</Button>
              </div>
            )}
          </>
        )}
      </Card>

      <Modal open={!!editing} onClose={() => setEditing(null)} size="sm" title="Edit reminder date"
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
          <Button onClick={() => act(() => api.patch(`/reminders/${editing.id}`, { remind_on: date }), 'Reminder rescheduled').then(() => setEditing(null))}>Save</Button></>}>
        <Input label="Send this reminder on" type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />
      </Modal>
      <PayModal payment={paying ? { ...paying } : null} onClose={() => setPaying(null)} onPaid={reload} />
    </>
  )
}
