import { useMemo, useState } from 'react'
import { CheckCircle2, MessageCircle, Phone } from 'lucide-react'
import { useActions } from '../lib/actions'
import { useFetch } from '../lib/hooks'
import { FREQUENCIES, clientName, daysFromToday, money } from '../lib/format'
import PaymentList from '../components/PaymentList'
import { Button, Card, Empty, ErrorBox, Figures, FilterSelect, IconButton, PageHeader, SearchInput, Spinner } from '../components/ui'

const categoryOf = (p) => p.subscription?.service?.category?.trim() || 'Other'
const total = (rows) => rows.reduce((t, p) => t + Number(p.amount || 0), 0)
const isLate = (p) => daysFromToday(p.due_date) < 0
const isSoon = (p) => { const d = daysFromToday(p.due_date); return d >= 0 && d <= 7 }

/** Who owes what: every unpaid bill, client by client. */
export default function Dues() {
  const { open } = useActions()
  const { data, loading, error, reload } = useFetch('/dues')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [frequency, setFrequency] = useState('')
  const [show, setShow] = useState('all') // all | late | soon
  const [sort, setSort] = useState('late')

  const all = useMemo(() => data || [], [data])

  const categories = useMemo(() => {
    const m = {}
    all.forEach((p) => { const k = categoryOf(p); m[k] = (m[k] || 0) + Number(p.amount) })
    return Object.entries(m).sort((a, b) => b[1] - a[1])
  }, [all])

  const clients = useMemo(() => {
    const q = search.trim().toLowerCase()
    const m = new Map()
    all.filter((p) => (!category || categoryOf(p) === category)
      && (!frequency || p.subscription?.billing_frequency === frequency)
      && (show === 'all' || (show === 'late' ? isLate(p) : isSoon(p)))
      && (!q || [clientName(p.client), p.client?.name, p.client?.mobile, p.subscription?.title].some((x) => String(x || '').toLowerCase().includes(q)))
    ).forEach((p) => {
      if (!m.has(p.client_id)) m.set(p.client_id, { client: p.client, items: [] })
      m.get(p.client_id).items.push(p)
    })
    const list = [...m.values()].map((g) => ({ ...g, owed: total(g.items), late: total(g.items.filter(isLate)), oldest: g.items[0].due_date })) // the API sorts by due date
    return list.sort({
      late: (a, b) => b.late - a.late || b.owed - a.owed,
      amount: (a, b) => b.owed - a.owed,
      oldest: (a, b) => a.oldest.localeCompare(b.oldest),
      name: (a, b) => clientName(a.client).localeCompare(clientName(b.client)),
    }[sort])
  }, [all, search, category, frequency, show, sort])

  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  const late = all.filter(isLate)
  const soon = all.filter(isSoon)
  const filtered = category || frequency || show !== 'all' || search
  const pick = (v) => () => setShow(show === v ? 'all' : v)
  const clear = () => { setSearch(''); setCategory(''); setFrequency(''); setShow('all') }

  return (
    <>
      <PageHeader title="Dues" actions={<Button onClick={() => open('bill')}>Bill a client</Button>} />

      <Figures items={[
        { label: 'Clients owe you', value: money(total(all)), note: `${all.length} unpaid`, onClick: () => setShow('all'), active: show === 'all' },
        { label: 'Late', value: money(total(late)), note: `${late.length} past the due date`, tone: late.length ? 'red' : undefined, onClick: pick('late'), active: show === 'late' },
        { label: 'Next 7 days', value: money(total(soon)), note: `${soon.length} coming up`, onClick: pick('soon'), active: show === 'soon' },
      ]} />

      {all.length === 0 ? <Card className="mt-4"><Empty icon={CheckCircle2} title="Everyone has paid" /></Card> : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <SearchInput className="max-sm:col-span-2" placeholder="Search client, mobile or service" value={search} onChange={(e) => setSearch(e.target.value)} />
            <FilterSelect aria-label="Service type" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All service types</option>
              {categories.map(([k, v]) => <option key={k} value={k}>{k} ({money(v)})</option>)}
            </FilterSelect>
            <FilterSelect aria-label="Billing" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
              <option value="">Any billing</option>
              {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </FilterSelect>
            <FilterSelect aria-label="Sort" className="max-sm:col-span-2" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="late">Most late first</option>
              <option value="oldest">Oldest first</option>
              <option value="amount">Biggest amount first</option>
              <option value="name">Client name</option>
            </FilterSelect>
          </div>
          {filtered && (
            <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <span>{money(clients.reduce((t, g) => t + g.owed, 0))} from {clients.length} client{clients.length === 1 ? '' : 's'}</span>
              <Button variant="ghost" size="sm" onClick={clear}>Clear filters</Button>
            </div>
          )}

          <div className="mt-4 space-y-4">
            {clients.length === 0 && <Card><Empty title="No dues match" action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} /></Card>}
            {clients.map((g) => (
              <Card key={g.client.id} className="overflow-hidden">
                <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-2.5 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <button type="button" title="Open client" onClick={() => open('clientPanel', { id: g.client.id })} className="block max-w-full truncate text-left text-[15px] font-semibold text-slate-900 hover:text-brand hover:underline">{clientName(g.client)}</button>
                    <div className="text-[13px] text-slate-600">
                      Owes <b className="font-semibold tabular-nums text-slate-900">{money(g.owed)}</b>{g.late > 0 && <>, <span className="font-medium tabular-nums text-red-700">{money(g.late)} late</span></>}
                    </div>
                  </div>
                  <a href={`tel:${g.client.mobile}`} title="Call" aria-label={`Call ${clientName(g.client)}`} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Phone className="size-4" /></a>
                  <IconButton icon={MessageCircle} title="Send full statement on WhatsApp" onClick={() => open('whatsapp', { clientId: g.client.id })} />
                </div>
                <PaymentList payments={g.items} showClient={false} />
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  )
}
