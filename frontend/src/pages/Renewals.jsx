import { useState } from 'react'
import { useActions } from '../lib/actions'
import { useFetch } from '../lib/hooks'
import { FREQUENCIES, clientName, daysFromToday, dueText, fmtDate, money } from '../lib/format'
import PaymentList from '../components/PaymentList'
import { Card, CardHeader, Empty, ErrorBox, PageHeader, Row, RowList, Spinner, Tabs } from '../components/ui'

const GROUPS = [
  ['Late', (d) => d < 0], ['Next 7 days', (d) => d >= 0 && d <= 7], ['Next 30 days', (d) => d > 7 && d <= 30], ['Later', (d) => d > 30],
]

export default function Renewals() {
  const { open } = useActions()
  const [tab, setTab] = useState('')
  const { data, loading, error, reload } = useFetch('/payments', { status: 'open', frequency: tab, per_page: 500 })
  const expiring = useFetch('/subscriptions', { expiring: 1 })
  const groups = GROUPS.map(([name, test]) => [name, (data?.data || []).filter((p) => test(daysFromToday(p.due_date)))]).filter(([, g]) => g.length)

  return (
    <>
      <PageHeader title="Renewals" />
      <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ value: '', label: 'All' }, ...FREQUENCIES]} /></div>
      <div className="space-y-4">
        {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : groups.length === 0 ? <Card><Empty title="Nothing to renew" /></Card> : groups.map(([name, g]) => (
          <Card key={name} className="overflow-hidden">
            <CardHeader title={name} action={<span className="text-sm font-semibold tabular-nums">{money(g.reduce((a, p) => a + Number(p.amount), 0))}</span>} />
            <div className="mt-2"><PaymentList payments={g} /></div>
          </Card>
        ))}
        {expiring.data?.length > 0 && (
          <Card className="overflow-hidden">
            <CardHeader title="Services ending in the next 90 days" />
            <RowList className="mt-2">
              {expiring.data.map((s) => <Row key={s.id} onClick={() => open('subscription', { subscription: s })} hint="Change end date" title={s.title} detail={clientName(s.client)} amount={fmtDate(s.end_date)} amountNote={dueText(s.end_date)} />)}
            </RowList>
          </Card>
        )}
      </div>
    </>
  )
}
