import { useState } from 'react'
import { MessageCircle, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useActions } from '../lib/actions'
import { useDebounced, useFetch } from '../lib/hooks'
import { clientName, money } from '../lib/format'
import { t as tr, tn } from '../lib/i18n'
import { CATEGORIES } from '../components/forms'
import { Badge, Button, Card, Empty, ErrorBox, FilterSelect, IconButton, Menu, PageHeader, Row, RowList, SearchInput, Spinner } from '../components/ui'

export default function Clients() {
  const { open } = useActions()
  const [search, setSearch] = useState('')
  const [active, setActive] = useState('')
  const [category, setCategory] = useState('')
  const [dues, setDues] = useState('')
  const q = useDebounced(search)
  const { data, loading, error, reload } = useFetch('/clients', { search: q, active, category, dues })
  const filtered = q || active || category || dues
  const rows = dues ? [...(data || [])].sort((a, b) => Number(b.overdue_amount || 0) - Number(a.overdue_amount || 0) || Number(b.pending_amount || 0) - Number(a.pending_amount || 0)) : data

  return (
    <>
      <PageHeader title="Clients" actions={<Button onClick={() => open('client')}>Add client</Button>} />
      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 p-4 sm:flex sm:flex-wrap sm:px-5">
          <SearchInput className="max-sm:col-span-2" placeholder="Search name, business or mobile" value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterSelect aria-label="Payment" value={dues} onChange={(e) => setDues(e.target.value)}>
            <option value="">{tr('Paid or unpaid')}</option><option value="pending">{tr('Has unpaid bills')}</option><option value="overdue">{tr('Late')}</option>
          </FilterSelect>
          <FilterSelect aria-label="Status" value={active} onChange={(e) => setActive(e.target.value)}>
            <option value="">{tr('Any status')}</option><option value="1">{tr('Active')}</option><option value="0">{tr('Inactive')}</option>
          </FilterSelect>
          <FilterSelect aria-label="Category" className="max-sm:col-span-2" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">{tr('All categories')}</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{tr(c)}</option>)}
          </FilterSelect>
        </div>
        {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : rows.length === 0 ? (
          filtered ? <Empty title="No clients match" /> : <Empty icon={Users} title="No clients yet" hint="Add a client and their work together. Bills are made from that." action={<Button onClick={() => open('newWork')}>New work</Button>} />
        ) : (
          <RowList>
            {rows.map((c) => {
              const owed = Number(c.pending_amount || 0)
              const late = Number(c.overdue_amount || 0)
              return (
                <Row key={c.id} onClick={() => open('clientPanel', { id: c.id })} title={clientName(c)}
                  detail={[c.business_name && c.name, c.mobile, tn(c.active_services_count, '{n} active service', '{n} active services')].filter(Boolean).join(', ')}
                  badges={!c.is_active && <Badge tone="amber">{tr('Inactive')}</Badge>}
                  amount={owed > 0 ? money(owed) : tr('Paid up')} amountClass={owed > 0 ? undefined : 'font-medium text-emerald-700'}
                  amountNote={late > 0 ? <span className="font-medium text-red-700">{late === owed ? tr('late') : tr('{amount} late', { amount: money(late) })}</span> : tr('{amount} paid so far', { amount: money(c.revenue) })}
                  actions={<>
                    <IconButton className="max-sm:hidden" icon={MessageCircle} title="Send statement on WhatsApp" onClick={() => open('whatsapp', { clientId: c.id })} />
                    <Menu items={[
                      { label: 'New work', icon: Plus, onClick: () => open('newWork', { defaults: { client_id: c.id } }) },
                      { label: 'Bill for one-time work', icon: Plus, onClick: () => open('bill', { clientId: c.id }) },
                      { label: 'Send statement', icon: MessageCircle, onClick: () => open('whatsapp', { clientId: c.id }) },
                      { label: 'Edit client', icon: Pencil, onClick: () => open('client', { client: c }) },
                      { label: 'Delete client', icon: Trash2, danger: true, onClick: () => open('deleteClient', { client: c }) },
                    ]} />
                  </>} />
              )
            })}
          </RowList>
        )}
      </Card>
    </>
  )
}
