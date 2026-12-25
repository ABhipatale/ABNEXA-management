import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { useActions } from '../lib/actions'
import { useDebounced, useFetch } from '../lib/hooks'
import { downloadCSV, fmtDate, modeLabel, money, toISO, todayISO } from '../lib/format'
import { t as tr, withLang } from '../lib/i18n'
import { Button, Card, Empty, ErrorBox, Figures, IconButton, PageHeader, SearchInput, Spinner, Tabs } from '../components/ui'
import { BillList, MoneyList } from '../components/MoneyList'

const monthStart = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1)
const EMPTY = { '': 'No money recorded this month', in: 'No money came in this month', out: 'Nothing spent this month' }

/** The cashbook: a month of money in and out, and the bills still to pay. */
export default function Money() {
  const { open } = useActions()
  const [params, setParams] = useSearchParams()
  const tab = params.get('show') || ''
  const setTab = (t) => setParams(t ? { show: t } : {}, { replace: true })
  const [month, setMonth] = useState(monthStart)
  const [search, setSearch] = useState('')
  const q = useDebounced(search)
  const last = toISO(new Date(month.getFullYear(), month.getMonth() + 1, 0))
  const isNow = toISO(month) === toISO(monthStart())
  const { data, loading, error, reload } = useFetch('/money', { from: toISO(month), to: last, kind: tab === 'bills' ? '' : tab, search: q })
  const billsQuery = useFetch('/bills')
  const move = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
  const t = data?.totals

  const exportCsv = () => downloadCSV(`cashbook-${toISO(month).slice(0, 7)}.csv`, [
    ['Date', 'Type', 'Name', 'Details', 'Mode', 'In', 'Out'],
    ...data.rows.map((r) => [r.date, r.kind, r.title, r.detail, withLang('en', () => modeLabel(r.mode)), r.direction === 'in' ? r.amount : '', r.direction === 'out' ? r.amount : '']),
  ])

  return (
    <>
      <PageHeader title="Money" actions={<>
        <Button onClick={() => open('expense')}>Add expense</Button>
        <Button variant="secondary" onClick={() => open('income')}>Add income</Button>
      </>} />

      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <IconButton icon={ChevronLeft} title="Previous month" onClick={() => move(-1)} />
          <span className="min-w-36 text-center text-sm font-semibold">{fmtDate(month, { month: 'long', year: 'numeric' })}</span>
          <IconButton icon={ChevronRight} title="Next month" disabled={isNow} onClick={() => move(1)} />
          {!isNow && <Button size="sm" variant="ghost" onClick={() => setMonth(monthStart())}>This month</Button>}
        </div>
        <Button size="sm" variant="ghost" icon={Download} disabled={!data?.rows.length} onClick={exportCsv}>Export</Button>
      </div>

      {t && (
        <Figures items={[
          { label: 'Money in', value: money(t.in), tone: 'green', note: t.udhari_got > 0 ? tr('includes {amount} udhari', { amount: money(t.udhari_got) }) : undefined, onClick: () => setTab(tab === 'in' ? '' : 'in'), active: tab === 'in' },
          { label: 'Money out', value: money(t.out), tone: 'red', note: t.udhari_gave > 0 ? tr('includes {amount} udhari', { amount: money(t.udhari_gave) }) : undefined, onClick: () => setTab(tab === 'out' ? '' : 'out'), active: tab === 'out' },
          { label: t.profit < 0 ? 'Loss' : 'Profit', value: money(Math.abs(t.profit)), note: 'without udhari', tone: t.profit < 0 ? 'red' : undefined },
          { label: 'Balance now', value: data.balance ? money(data.balance.total) : tr('Not set'), note: data.balance ? tr('cash {amount}', { amount: money(data.balance.cash) }) : 'tap to enter it', onClick: () => open('balance', { balance: data.balance }) },
        ]} />
      )}

      <Card className="mt-4 overflow-hidden">
        <div className="px-4 sm:px-5"><Tabs value={tab} onChange={setTab} tabs={[
          { value: '', label: 'All' }, { value: 'in', label: 'In' }, { value: 'out', label: 'Out' }, { value: 'bills', label: 'Bills to pay', count: billsQuery.data?.length },
        ]} /></div>
        {tab === 'bills' ? (
          billsQuery.error ? <ErrorBox error={billsQuery.error} onRetry={billsQuery.reload} /> : !billsQuery.data ? <Spinner /> : billsQuery.data.length ? <BillList bills={billsQuery.data} />
            : <Empty title="No bills to pay" hint="Add rent, salaries or renewals and they show up before they are due." action={<Button variant="secondary" onClick={() => open('expense', { paid: false })}>Add bill</Button>} />
        ) : (
          <>
            <div className="px-4 py-3 sm:px-5"><SearchInput placeholder="Search this month" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            {error ? <ErrorBox error={error} onRetry={reload} /> : loading && !data ? <Spinner /> : data.rows.length ? <MoneyList rows={data.rows} grouped />
              : <Empty title={q ? tr('Nothing found for "{text}"', { text: q }) : isNow || toISO(month) > todayISO() ? EMPTY[tab] : EMPTY[tab].replace('this', 'that')} />}
          </>
        )}
      </Card>
    </>
  )
}
