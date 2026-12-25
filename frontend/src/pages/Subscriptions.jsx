import { useState } from 'react'
import { Pencil, Repeat, Trash2, User } from 'lucide-react'
import { useActions } from '../lib/actions'
import { useDebounced, useFetch } from '../lib/hooks'
import { FREQUENCIES, clientName, fmtDate, freqLabel, label, money } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { Button, Card, Empty, ErrorBox, FilterSelect, Menu, PageHeader, Row, RowList, SearchInput, Spinner, StatusBadge } from '../components/ui'

export default function Subscriptions() {
  const { open } = useActions()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [frequency, setFrequency] = useState('')
  const q = useDebounced(search)
  const { data, loading, error, reload } = useFetch('/subscriptions', { search: q, status, billing_frequency: frequency })
  const add = <Button onClick={() => open('newWork')}>New work</Button>

  return (
    <>
      <PageHeader title="Client services" subtitle="What each client pays for. Bills are made from these." actions={add} />
      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 p-4 sm:flex sm:flex-wrap sm:px-5">
          <SearchInput className="max-sm:col-span-2" placeholder="Search client or service" value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterSelect aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{tr('Any status')}</option>
            {['active', 'paused', 'expired', 'cancelled', 'completed'].map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </FilterSelect>
          <FilterSelect aria-label="Billing" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
            <option value="">{tr('Any billing')}</option>
            {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{tr(f.label)}</option>)}
          </FilterSelect>
        </div>
        {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.length === 0 ? (
          q || status || frequency ? <Empty title="No services match" /> : <Empty icon={Repeat} title="No client services yet" action={add} />
        ) : (
          <RowList>
            {data.map((s) => (
              <Row key={s.id} onClick={() => open('subscription', { subscription: s })} hint="Edit service" title={s.title}
                detail={[clientName(s.client), s.domain, s.end_date && tr('ends {date}', { date: fmtDate(s.end_date) })].filter(Boolean).join(', ')}
                badges={<>{s.status !== 'active' && <StatusBadge status={s.status} />}{s.status === 'active' && s.payment_status === 'overdue' && <StatusBadge status="overdue" />}</>}
                amount={money(s.amount)} amountNote={s.milestones?.length ? tr('{n} instalments', { n: s.milestones.length }) : freqLabel(s.billing_frequency)}
                actions={<Menu items={[
                  { label: 'Edit service', icon: Pencil, onClick: () => open('subscription', { subscription: s }) },
                  { label: 'Open client', icon: User, onClick: () => open('clientPanel', { id: s.client_id }) },
                  { label: 'Delete service', icon: Trash2, danger: true, onClick: () => open('deleteSubscription', { subscription: s }) },
                ]} />} />
            ))}
          </RowList>
        )}
      </Card>
    </>
  )
}
