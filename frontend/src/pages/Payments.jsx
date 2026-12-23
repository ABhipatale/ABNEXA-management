import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CreditCard } from 'lucide-react'
import { useDebounced, useFetch } from '../lib/hooks'
import { FREQUENCIES, money } from '../lib/format'
import { Button, Card, Empty, ErrorBox, FilterSelect, PageHeader, SearchInput, Spinner, Tabs } from '../components/ui'
import PaymentTable from '../components/PaymentTable'

export default function Payments() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || 'open'
  const [search, setSearch] = useState('')
  const [frequency, setFrequency] = useState('')
  const [method, setMethod] = useState('')
  const [page, setPage] = useState(1)
  const q = useDebounced(search)
  const { data, loading, error, reload } = useFetch('/payments', { status: status === 'all' ? '' : status, search: q, frequency, payment_method: method, page, per_page: 25 })

  const setStatus = (s) => { setParams({ status: s }); setPage(1) }
  const rows = data?.data || []

  return (
    <>
      <PageHeader title="Payments" subtitle="Every payment is confirmed by you — nothing is marked paid automatically." />
      <Card>
        <div className="space-y-3 p-4">
          <Tabs value={status} onChange={setStatus} tabs={[
            { value: 'open', label: 'All due' }, { value: 'pending', label: 'Upcoming' }, { value: 'overdue', label: 'Overdue' }, { value: 'paid', label: 'Paid' }, { value: 'all', label: 'Everything' },
          ]} />
          <div className="flex flex-wrap gap-2">
            <SearchInput placeholder="Search client, service, receipt…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
            <FilterSelect value={frequency} onChange={(e) => { setFrequency(e.target.value); setPage(1) }}>
              <option value="">All billing types</option>
              {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </FilterSelect>
            {status === 'paid' && (
              <FilterSelect value={method} onChange={(e) => { setMethod(e.target.value); setPage(1) }}>
                <option value="">Online + offline</option><option value="online">Online</option><option value="offline">Offline</option>
              </FilterSelect>
            )}
          </div>
        </div>
        {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : rows.length === 0 ? (
          <Empty icon={CreditCard} title="No payments match" hint="Payments are created automatically from your subscriptions." />
        ) : (
          <>
            <PaymentTable payments={rows} onChanged={reload} />
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
              <span>{data.total} payment{data.total === 1 ? '' : 's'} · page total {money(rows.reduce((a, p) => a + Number(p.amount), 0))}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button size="sm" variant="secondary" disabled={page >= data.last_page} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </>
  )
}
