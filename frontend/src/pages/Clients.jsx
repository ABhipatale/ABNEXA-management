import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { MessageCircle, Pencil, Phone, Plus, Trash2, Users } from 'lucide-react'
import { api } from '../lib/api'
import { useDebounced, useFetch } from '../lib/hooks'
import { fmtDate, money } from '../lib/format'
import { Badge, Button, Card, ConfirmModal, Empty, ErrorBox, FilterSelect, IconButton, PageHeader, SearchInput, Spinner, Table, Td, Th, useToast } from '../components/ui'
import { ClientModal } from '../components/forms'
import { t } from '../lib/i18n'

export default function Clients() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [active, setActive] = useState('')
  const [category, setCategory] = useState('')
  const [dues, setDues] = useState('')
  const q = useDebounced(search)
  const { data, loading, error, reload } = useFetch('/clients', { search: q, active, category, dues })
  const [modal, setModal] = useState(null) // {client?}
  const [deleting, setDeleting] = useState(null)
  const toast = useToast()
  const nav = useNavigate()

  useEffect(() => {
    if (params.get('new')) { setModal({}); setParams({}, { replace: true }) }
  }, [params, setParams])

  return (
    <>
      <PageHeader title={t('Clients')} subtitle={t('Everyone you provide services to.')} actions={<Button icon={Plus} onClick={() => setModal({})}>{t('Add client')}</Button>} />
      <Card>
        <div className="flex flex-wrap gap-2 p-4">
          <SearchInput placeholder={t('Search name, business, mobile…')} value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterSelect value={active} onChange={(e) => setActive(e.target.value)}>
            <option value="">{t('All clients')}</option>
            <option value="1">{t('Active')}</option>
            <option value="0">{t('Inactive')}</option>
          </FilterSelect>
          <FilterSelect value={dues} onChange={(e) => setDues(e.target.value)}>
            <option value="">{t('Any payment status')}</option>
            <option value="pending">{t('With dues')}</option>
            <option value="overdue">{t('With overdue')}</option>
          </FilterSelect>
          <FilterSelect value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">{t('All categories')}</option>
            {['Retail', 'Hospitality', 'Healthcare', 'Distribution', 'Dairy', 'Education', 'Services', 'Other'].map((c) => <option key={c}>{c}</option>)}
          </FilterSelect>
        </div>
        {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.length === 0 ? (
          <Empty icon={Users} title={t('No clients found')} hint="Add your first client to start tracking services and payments." action={<Button icon={Plus} onClick={() => setModal({})}>Add client</Button>} />
        ) : (
          <Table>
            <thead className="border-y border-slate-100 bg-slate-50/60">
              <tr><Th>{t('Client')}</Th><Th>{t('Contact')}</Th><Th>{t('Category')}</Th><Th className="text-right">{t('Services')}</Th><Th>{t('First payment')}</Th><Th className="text-right">{t('Revenue')}</Th><Th className="text-right">{t('Remaining')}</Th><Th className="text-right">{t('Overdue')}</Th><Th>{t('Status')}</Th><Th /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(dues ? [...data].sort((a, b) => Number(b.overdue_amount || 0) - Number(a.overdue_amount || 0) || Number(b.pending_amount || 0) - Number(a.pending_amount || 0)) : data).map((c) => (
                <tr key={c.id} className="cursor-pointer hover:bg-slate-50/60" onClick={() => nav(`/clients/${c.id}`)}>
                  <Td>
                    <div className="font-medium text-slate-900">{c.business_name || c.name}</div>
                    <div className="text-xs text-slate-500">{c.business_name ? c.name : c.email}</div>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-1.5 text-slate-700"><Phone className="size-3.5 text-slate-400" />{c.mobile}</div>
                    {c.whatsapp && <div className="flex items-center gap-1.5 text-xs text-slate-500"><MessageCircle className="size-3.5 text-slate-400" />{c.whatsapp}</div>}
                  </Td>
                  <Td className="text-slate-600">{c.category || '—'}</Td>
                  <Td className="text-right tabular-nums">{c.active_services_count}</Td>
                  <Td className="whitespace-nowrap text-slate-600">{c.first_payment_date ? fmtDate(c.first_payment_date) : '—'}</Td>
                  <Td className="text-right font-medium tabular-nums">{money(c.revenue)}</Td>
                  <Td className={`text-right tabular-nums ${Number(c.pending_amount) > 0 ? 'text-amber-700' : 'text-slate-400'}`}>{money(c.pending_amount)}</Td>
                  <Td className={`text-right tabular-nums ${Number(c.overdue_amount) > 0 ? 'font-medium text-red-600' : 'text-slate-400'}`}>{money(c.overdue_amount)}</Td>
                  <Td><Badge tone={c.is_active ? 'green' : 'slate'}>{t(c.is_active ? 'Active' : 'Inactive')}</Badge></Td>
                  <Td className="text-right" onClick={(e) => e.stopPropagation()}>
                    <IconButton icon={Pencil} title="Edit" onClick={() => setModal({ client: c })} />
                    <IconButton icon={Trash2} title="Delete" onClick={() => setDeleting(c)} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <ClientModal open={!!modal} client={modal?.client} onClose={() => setModal(null)} onSaved={reload} />
      <ConfirmModal open={!!deleting} danger title="Delete client?" confirmLabel="Delete"
        message={`Delete ${deleting?.business_name || deleting?.name} along with their services, pending payments and work history? Clients with confirmed payments can't be deleted — mark them inactive instead.`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try { await api.del(`/clients/${deleting.id}`); toast('Client deleted'); reload() } catch (e) { toast(e.message, 'error') }
          setDeleting(null)
        }} />
    </>
  )
}
