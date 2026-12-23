import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Wrench } from 'lucide-react'
import { api } from '../lib/api'
import { useDebounced, useFetch } from '../lib/hooks'
import { clientName } from '../lib/format'
import { Button, Card, ConfirmModal, Empty, ErrorBox, FilterSelect, PageHeader, SearchInput, Spinner, useToast } from '../components/ui'
import { ActivityModal, Timeline } from '../components/forms'

export default function WorkHistory() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [client, setClient] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const q = useDebounced(search)
  const clients = useFetch('/clients')
  const { data, loading, error, reload } = useFetch('/activities', { search: q, client_id: client, status, priority, per_page: 100 })
  const [modal, setModal] = useState(null)
  const [del, setDel] = useState(null)
  const toast = useToast()

  useEffect(() => { if (params.get('new')) { setModal({}); setParams({}, { replace: true }) } }, [params, setParams])

  return (
    <>
      <PageHeader title="Work History" subtitle="A timeline of every change and piece of work done for your clients." actions={<Button icon={Plus} onClick={() => setModal({})}>Log work</Button>} />
      <Card>
        <div className="flex flex-wrap gap-2 p-4">
          <SearchInput placeholder="Search work…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterSelect value={client} onChange={(e) => setClient(e.target.value)}>
            <option value="">All clients</option>
            {clients.data?.map((c) => <option key={c.id} value={c.id}>{clientName(c)}</option>)}
          </FilterSelect>
          <FilterSelect value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Any status</option><option value="pending">Pending</option><option value="in_progress">In progress</option><option value="completed">Completed</option>
          </FilterSelect>
          <FilterSelect value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="">Any priority</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </FilterSelect>
        </div>
        <div className="border-t border-slate-100 p-5">
          {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.data.length === 0 ? (
            <Empty icon={Wrench} title="No work logged" hint="Record changes, fixes and requests so nothing is forgotten." action={<Button icon={Plus} onClick={() => setModal({})}>Log work</Button>} />
          ) : (
            <Timeline items={data.data} showClient onEdit={(a) => setModal({ a })} onDelete={setDel} />
          )}
        </div>
      </Card>
      <ActivityModal open={!!modal} activity={modal?.a} onClose={() => setModal(null)} onSaved={reload} />
      <ConfirmModal open={!!del} danger title="Delete work entry?" confirmLabel="Delete" message={del?.title} onClose={() => setDel(null)}
        onConfirm={async () => { try { await api.del(`/activities/${del.id}`); toast('Deleted'); reload() } catch (e) { toast(e.message, 'error') } setDel(null) }} />
    </>
  )
}
