import { useMemo, useState } from 'react'
import { CalendarClock } from 'lucide-react'
import { useFetch } from '../lib/hooks'
import { clientName, daysFromToday, fmtDate, money } from '../lib/format'
import { Card, CardHeader, Empty, ErrorBox, PageHeader, Spinner, StatCard, StatusBadge, Tabs } from '../components/ui'
import PaymentTable from '../components/PaymentTable'
import { AlertTriangle, CalendarDays, Hourglass } from 'lucide-react'

const GROUPS = [
  ['Overdue', (d) => d < 0],
  ['Next 7 days', (d) => d >= 0 && d <= 7],
  ['Next 30 days', (d) => d > 7 && d <= 30],
  ['Later', (d) => d > 30],
]

export default function Renewals() {
  const [tab, setTab] = useState('')
  const { data, loading, error, reload } = useFetch('/payments', { status: 'open', frequency: tab, per_page: 500 })
  const expiring = useFetch('/subscriptions', { expiring: 1 })
  const rows = data?.data || []

  const grouped = useMemo(() => GROUPS.map(([name, test]) => [name, rows.filter((p) => test(daysFromToday(p.due_date)))]), [rows])
  const sum = (arr) => arr.reduce((a, p) => a + Number(p.amount), 0)

  return (
    <>
      <PageHeader title="Renewals" subtitle="Everything due, grouped by urgency." />
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard title="Overdue" value={money(sum(grouped[0][1]))} sub={`${grouped[0][1].length} payments`} icon={AlertTriangle} accent="red" />
        <StatCard title="Due in 7 days" value={money(sum(grouped[1][1]))} sub={`${grouped[1][1].length} payments`} icon={Hourglass} accent="amber" />
        <StatCard title="Due in 30 days" value={money(sum(grouped[1][1]) + sum(grouped[2][1]))} sub={`${grouped[1][1].length + grouped[2][1].length} payments`} icon={CalendarDays} accent="blue" />
      </div>

      <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ value: '', label: 'All' }, { value: 'monthly', label: 'Monthly' }, { value: 'quarterly', label: 'Quarterly' }, { value: 'yearly', label: 'Yearly' }, { value: 'one_time', label: 'One-time' }, { value: 'custom', label: 'Custom' }]} /></div>

      {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : rows.length === 0 ? (
        <Card><Empty icon={CalendarClock} title="No renewals pending" hint="You're fully paid up." /></Card>
      ) : (
        <div className="space-y-4">
          {grouped.filter(([, g]) => g.length).map(([name, g]) => (
            <Card key={name}>
              <CardHeader title={name} subtitle={`${g.length} payment${g.length > 1 ? 's' : ''} · ${money(sum(g))}`} />
              <div className="mt-3"><PaymentTable payments={g} onChanged={reload} /></div>
            </Card>
          ))}
        </div>
      )}

      <Card className="mt-5">
        <CardHeader title="Services ending soon" subtitle="Active services with an end date in the next 90 days" />
        {!expiring.data?.length ? <Empty title="No services are ending soon" /> : (
          <ul className="divide-y divide-slate-100 p-2">
            {expiring.data.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                <div><div className="font-medium">{s.title}</div><div className="text-xs text-slate-500">{clientName(s.client)}</div></div>
                <div className="text-right"><div className="font-medium text-amber-700">{fmtDate(s.end_date)}</div><div className="text-xs text-slate-500">in {daysFromToday(s.end_date)} days</div></div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}
