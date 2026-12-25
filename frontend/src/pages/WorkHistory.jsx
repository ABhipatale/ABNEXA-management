import { useState } from 'react'
import { Wrench } from 'lucide-react'
import { useActions } from '../lib/actions'
import { useDebounced, useFetch } from '../lib/hooks'
import { clientName } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { Timeline } from '../components/forms'
import { Button, Card, Empty, ErrorBox, FilterSelect, PageHeader, SearchInput, Spinner } from '../components/ui'

export default function WorkHistory() {
  const { open } = useActions()
  const [search, setSearch] = useState('')
  const [client, setClient] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const q = useDebounced(search)
  const clients = useFetch('/clients')
  const { data, loading, error, reload } = useFetch('/activities', { search: q, client_id: client, status, priority, per_page: 100 })
  const add = <Button onClick={() => open('work', client ? { defaultClientId: Number(client) } : {})}>Log work</Button>

  return (
    <>
      <PageHeader title="Work history" actions={add} />
      <Card>
        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 p-4 sm:flex sm:flex-wrap sm:px-5">
          <SearchInput className="max-sm:col-span-2" placeholder="Search work" value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterSelect aria-label="Client" className="max-sm:col-span-2" value={client} onChange={(e) => setClient(e.target.value)}>
            <option value="">{tr('All clients')}</option>
            {clients.data?.map((c) => <option key={c.id} value={c.id}>{clientName(c)}</option>)}
          </FilterSelect>
          <FilterSelect aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{tr('Any status')}</option><option value="pending">{tr('Pending')}</option><option value="in_progress">{tr('In progress')}</option><option value="completed">{tr('Completed')}</option>
          </FilterSelect>
          <FilterSelect aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="">{tr('Any priority')}</option><option value="high">{tr('High')}</option><option value="medium">{tr('Medium')}</option><option value="low">{tr('Low')}</option>
          </FilterSelect>
        </div>
        <div className="p-4 sm:p-5">
          {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.data.length === 0 ? (
            q || client || status || priority ? <Empty title="No work matches" /> : <Empty icon={Wrench} title="No work logged yet" action={add} />
          ) : <Timeline items={data.data} showClient onEdit={(a) => open('work', { activity: a })} onDelete={(a) => open('deleteWork', { activity: a })} />}
        </div>
      </Card>
    </>
  )
}
