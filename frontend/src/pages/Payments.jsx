import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CreditCard } from 'lucide-react'
import { useActions } from '../lib/actions'
import { useDebounced, useFetch } from '../lib/hooks'
import { FREQUENCIES, money } from '../lib/format'
import { t as tr, tn } from '../lib/i18n'
import PaymentList from '../components/PaymentList'
import { Button, Card, Empty, ErrorBox, FilterSelect, PageHeader, SearchInput, Spinner, Tabs } from '../components/ui'

export default function Payments() {
  const { open } = useActions()
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || 'paid'
  const [search, setSearch] = useState('')
  const [frequency, setFrequency] = useState('')
  const [method, setMethod] = useState('')
  const [page, setPage] = useState(1)
  const q = useDebounced(search)
  const { data, loading, error, reload } = useFetch('/payments', { status: status === 'all' ? '' : status, search: q, frequency, payment_method: status === 'paid' ? method : '', page, per_page: 25 })
  const filter = (set) => (e) => { set(e.target.value); setPage(1) }
  const rows = data?.data || []

  return (
    <>
      <PageHeader title="All payments" actions={<Button onClick={() => open('receive')}>Receive payment</Button>} />
      <Card className="overflow-hidden">
        <div className="px-4 sm:px-5"><Tabs value={status} onChange={(s) => { setParams({ status: s }, { replace: true }); setPage(1) }} tabs={[
          { value: 'paid', label: 'Received' }, { value: 'open', label: 'Unpaid' }, { value: 'overdue', label: 'Late' }, { value: 'all', label: 'All' },
        ]} /></div>
        <div className="grid grid-cols-2 gap-2 border-b border-slate-100 px-4 py-3 sm:flex sm:flex-wrap sm:px-5">
          <SearchInput className="max-sm:col-span-2" placeholder="Search client, service or receipt" value={search} onChange={filter(setSearch)} />
          <FilterSelect aria-label="Billing" value={frequency} onChange={filter(setFrequency)}>
            <option value="">{tr('Any billing')}</option>
            {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{tr(f.label)}</option>)}
          </FilterSelect>
          {status === 'paid' && (
            <FilterSelect aria-label="Payment method" value={method} onChange={filter(setMethod)}>
              <option value="">{tr('Online and offline')}</option><option value="online">{tr('Online')}</option><option value="offline">{tr('Offline')}</option>
            </FilterSelect>
          )}
        </div>
        {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : rows.length === 0 ? (
          <Empty icon={CreditCard} title="No payments here" hint="Bills are made from the services you give clients." />
        ) : (
          <>
            <PaymentList payments={rows} />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm text-slate-600 sm:px-5">
              <span>{tn(data.total, '{n} payment, {amount} on this page', '{n} payments, {amount} on this page', { amount: money(rows.reduce((a, p) => a + Number(p.amount), 0)) })}</span>
              {data.last_page > 1 && <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button size="sm" variant="secondary" disabled={page >= data.last_page} onClick={() => setPage(page + 1)}>Next</Button>
              </div>}
            </div>
          </>
        )}
      </Card>
    </>
  )
}
