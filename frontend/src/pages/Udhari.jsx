import { useState } from 'react'
import { useActions } from '../lib/actions'
import { useFetch } from '../lib/hooks'
import { money } from '../lib/format'
import { Button, Card, Empty, ErrorBox, Figures, PageHeader, SearchInput, Spinner, Tabs } from '../components/ui'
import PeopleList, { filterPeople } from '../components/PeopleList'

/** Money lent to and borrowed from people, outside client bills. */
export default function Udhari() {
  const { open } = useActions()
  const { data, loading, error, reload } = useFetch('/udhari')
  const [show, setShow] = useState('open')
  const [search, setSearch] = useState('')
  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  const { totals: t, people } = data
  const rows = filterPeople(people, show, search)
  return (
    <>
      <PageHeader title="Udhari" actions={<Button onClick={() => open('udhari')}>Add udhari</Button>} />
      <Figures items={[
        { label: 'You will get', value: money(t.to_get), tone: 'green', onClick: () => setShow(show === 'get' ? 'open' : 'get'), active: show === 'get' },
        { label: 'You have to return', value: money(t.to_give), tone: t.to_give > 0 ? 'red' : undefined, onClick: () => setShow(show === 'give' ? 'open' : 'give'), active: show === 'give' },
      ]} />
      <Card className="mt-4 overflow-hidden">
        {people.length === 0 ? (
          <Empty title="No udhari yet" hint="Note money you give or take from anyone. Each person gets their own page with the balance." action={<Button onClick={() => open('udhari')}>Add udhari</Button>} />
        ) : (
          <>
            <div className="px-4 sm:px-5"><Tabs value={show} onChange={setShow} tabs={[{ value: 'open', label: 'Not settled' }, { value: 'get', label: 'To get' }, { value: 'give', label: 'To return' }, { value: 'settled', label: 'Settled' }]} /></div>
            <div className="px-4 py-3 sm:px-5"><SearchInput placeholder="Search name or mobile" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            {rows.length ? <PeopleList people={rows} /> : <Empty title={search ? 'Nobody matches' : 'Nobody here'} />}
          </>
        )}
      </Card>
    </>
  )
}
