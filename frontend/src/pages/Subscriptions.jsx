import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Pencil, Plus, Repeat, Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import { useDebounced, useFetch } from '../lib/hooks'
import { clientName, fmtDate, FREQUENCIES, freqLabel, money } from '../lib/format'
import { Button, Card, ConfirmModal, Empty, ErrorBox, FilterSelect, IconButton, PageHeader, SearchInput, Spinner, StatusBadge, Table, Td, Th, useToast } from '../components/ui'
import { SubscriptionModal } from '../components/forms'

export default function Subscriptions() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [frequency, setFrequency] = useState('')
  const q = useDebounced(search)
  const { data, loading, error, reload } = useFetch('/subscriptions', { search: q, status, billing_frequency: frequency })
  const [modal, setModal] = useState(null)
  const [del, setDel] = useState(null)
  const toast = useToast()

  useEffect(() => { if (params.get('new')) { setModal({}); setParams({}, { replace: true }) } }, [params, setParams])

  return (
    <>
      <PageHeader title="Subscriptions" subtitle="Each client's services and billing schedule. Payment records are generated automatically." actions={<Button icon={Plus} onClick={() => setModal({})}>New subscription</Button>} />
      <Card>
        <div className="flex flex-wrap gap-2 p-4">
          <SearchInput placeholder="Search client or service…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterSelect value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {['active', 'paused', 'expired', 'cancelled', 'completed'].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
          </FilterSelect>
          <FilterSelect value={frequency} onChange={(e) => setFrequency(e.target.value)}>
            <option value="">All billing types</option>
            {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </FilterSelect>
        </div>
        {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.length === 0 ? (
          <Empty icon={Repeat} title="No subscriptions found" action={<Button icon={Plus} onClick={() => setModal({})}>New subscription</Button>} />
        ) : (
          <Table>
            <thead className="border-y border-slate-100 bg-slate-50/60"><tr><Th>Client / Service</Th><Th>Billing</Th><Th>Next due</Th><Th>Service</Th><Th>Payment</Th><Th /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60">
                  <Td>
                    <div className="font-medium">{s.title}</div>
                    <Link to={`/clients/${s.client_id}`} className="text-xs text-slate-500 hover:text-brand-600">{clientName(s.client)}</Link>
                  </Td>
                  <Td className="whitespace-nowrap"><span className="font-medium tabular-nums">{money(s.amount)}</span> <span className="text-slate-500">· {freqLabel(s.billing_frequency)}</span></Td>
                  <Td className="whitespace-nowrap">{fmtDate(s.next_due_date)}{s.end_date && <div className="text-xs text-amber-700">ends {fmtDate(s.end_date)}</div>}</Td>
                  <Td><StatusBadge status={s.status} /></Td>
                  <Td>{s.status === 'active' ? <StatusBadge status={s.payment_status} /> : '—'}</Td>
                  <Td className="text-right whitespace-nowrap"><IconButton icon={Pencil} title="Edit" onClick={() => setModal({ s })} /><IconButton icon={Trash2} title="Delete" onClick={() => setDel(s)} /></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <SubscriptionModal open={!!modal} subscription={modal?.s} onClose={() => setModal(null)} onSaved={reload} />
      <ConfirmModal open={!!del} danger title="Delete subscription?" confirmLabel="Delete"
        message={`Delete “${del?.title}” and its pending payments? Subscriptions with confirmed payments can't be deleted — set them to Cancelled instead.`} onClose={() => setDel(null)}
        onConfirm={async () => { try { await api.del(`/subscriptions/${del.id}`); toast('Subscription deleted'); reload() } catch (e) { toast(e.message, 'error') } setDel(null) }} />
    </>
  )
}
