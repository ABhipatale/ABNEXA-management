import { useState } from 'react'
import { BellOff, Bell, CalendarClock, Check, Send } from 'lucide-react'
import { api } from '../lib/api'
import { useActions } from '../lib/actions'
import { useFetch } from '../lib/hooks'
import { clientName, dueText, fmtDate, fmtDateTime, label, money, todayISO } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { Badge, Button, Card, Empty, ErrorBox, FilterSelect, Input, Menu, Modal, PageHeader, Row, RowList, Spinner, StatusBadge, Tabs, useToast } from '../components/ui'

const STAGE = { before_8: '8 days before', before_3: '3 days before', due: 'On due date', overdue: 'Late', manual: 'Manual' }
const TYPES = ['payment_reminder', 'overdue_reminder', 'payment_received', 'service_expiry', 'daily_summary', 'weekly_summary', 'monthly_summary']
const sent = (log) => (log.status === 'failed' ? tr('Failed: {reason}', { reason: log.response }) : log.status === 'simulated' ? 'Logged only. SMS is in demo mode' : 'Reminder sent')

export default function Notifications() {
  const { open } = useActions()
  const toast = useToast()
  const { data, loading, error, reload } = useFetch('/notifications')
  const [tab, setTab] = useState('today')
  const [editing, setEditing] = useState(null)
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const history = useFetch(tab === 'history' ? '/notifications/history' : null, { type, page })

  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  const act = async (fn, ok) => {
    try { const r = await fn(); toast(typeof ok === 'function' ? ok(r) : ok, r?.status === 'failed' ? 'error' : 'success') } catch (e) { toast(e.message, 'error') }
  }

  const reminders = (items, empty) => items.length === 0 ? <Empty title={empty} /> : (
    <RowList>
      {items.map((r) => {
        const p = r.payment
        const set = (action, ok) => () => act(() => api.patch(`/reminders/${r.id}`, { action }), ok)
        return (
          <Row key={r.id} onClick={() => open('receive', { payment: p })} hint="Receive this payment" title={clientName(p.client)} detail={p.subscription?.title}
            badges={<><Badge>{tr(STAGE[r.stage] || r.stage)}, {fmtDate(r.remind_on, { day: 'numeric', month: 'short' })}</Badge>{r.status !== 'pending' && <StatusBadge status={r.status} />}</>}
            amount={money(p.amount)} amountNote={tr('due {when}', { when: dueText(p.due_date) })}
            actions={<Menu items={[
              { label: 'Send to me now', icon: Send, onClick: () => act(() => api.post(`/reminders/${r.id}/resend`), sent) },
              { label: 'Change date', icon: CalendarClock, onClick: () => setEditing(r) },
              r.status === 'disabled' ? { label: 'Turn on', icon: Bell, onClick: set('enable', 'Reminder turned on') } : { label: 'Turn off', icon: BellOff, onClick: set('disable', 'Reminder turned off') },
              { label: 'Mark as done', icon: Check, onClick: set('complete', 'Reminder done') },
            ]} />} />
        )
      })}
    </RowList>
  )

  const logs = (items, empty) => items.length === 0 ? <Empty title={empty} /> : (
    <ul className="divide-y divide-slate-100">
      {items.map((l) => (
        <li key={l.id} className="px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-slate-900">{l.title}</span>
            {l.channel !== 'system' && <Badge tone={l.status === 'failed' ? 'red' : l.status === 'simulated' ? 'blue' : 'green'}>{l.status === 'simulated' ? tr('Not sent, demo mode') : label(l.status)}</Badge>}
            <span className="ml-auto text-xs text-slate-500">{fmtDateTime(l.sent_at)}</span>
          </div>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{l.message}</p>
        </li>
      ))}
    </ul>
  )

  return (
    <>
      <PageHeader title="Notifications" actions={data.unread > 0 && <Button variant="secondary" onClick={() => act(() => api.post('/notifications/read-all'), 'All marked as read')}>Mark all read</Button>} />
      <Card className="overflow-hidden">
        <div className="px-4 sm:px-5"><Tabs value={tab} onChange={setTab} tabs={[
          { value: 'today', label: 'Today', count: data.today.length }, { value: 'overdue', label: 'Late', count: data.overdue.length },
          { value: 'upcoming', label: 'Upcoming', count: data.upcoming.length }, { value: 'history', label: 'History' },
        ]} /></div>
        {tab === 'today' && reminders(data.today, 'No reminders today')}
        {tab === 'upcoming' && reminders(data.upcoming, 'No upcoming reminders')}
        {tab === 'overdue' && (data.overdue.length === 0 ? <Empty title="No late payments" /> : (
          <RowList>
            {data.overdue.map((p) => (
              <Row key={p.id} onClick={() => open('receive', { payment: p })} hint="Receive this payment" title={clientName(p.client)}
                detail={[p.subscription?.title, p.last_reminded_at && tr('reminded {when}', { when: fmtDateTime(p.last_reminded_at) })].filter(Boolean).join(', ')}
                amount={money(p.amount)} amountNote={<span className="font-medium text-red-700">{dueText(p.due_date)}</span>}
                actions={<Menu items={[
                  { label: 'Send reminder to me', icon: Send, onClick: () => act(() => api.post(`/payments/${p.id}/remind`), sent) },
                  { label: 'Remind client on WhatsApp', icon: Send, onClick: () => open('whatsapp', { clientId: p.client_id, payment: p }) },
                ]} />} />
            ))}
          </RowList>
        ))}
        {tab === 'history' && (
          <>
            <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
              <FilterSelect aria-label="Type" value={type} onChange={(e) => { setType(e.target.value); setPage(1) }}>
                <option value="">{tr('Everything')}</option>
                {TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}
              </FilterSelect>
            </div>
            {history.error ? <ErrorBox error={history.error} onRetry={history.reload} /> : !history.data ? <Spinner /> : logs(history.data.data, 'Nothing here yet')}
            {history.data?.last_page > 1 && (
              <div className="flex justify-end gap-2 border-t border-slate-200 p-3">
                <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button size="sm" variant="secondary" disabled={page >= history.data.last_page} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            )}
          </>
        )}
      </Card>
      {editing && <ReminderDate reminder={editing} onClose={() => setEditing(null)} act={act} />}
    </>
  )
}

function ReminderDate({ reminder, onClose, act }) {
  const [date, setDate] = useState(reminder.remind_on)
  return (
    <Modal onClose={onClose} size="sm" title="Change reminder date"
      onSubmit={() => act(() => api.patch(`/reminders/${reminder.id}`, { remind_on: date }), 'Reminder date changed').then(onClose)}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit">Save date</Button></>}>
      <Input label="Remind me on" type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />
    </Modal>
  )
}
