import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CalendarClock, CheckCircle2, MessageCircle, Phone, Users, Wallet } from 'lucide-react'
import { useFetch } from '../lib/hooks'
import { FREQUENCIES, clientName, daysFromToday, fmtDate, freqLabel, money } from '../lib/format'
import { Badge, Button, Card, Empty, ErrorBox, FilterSelect, IconButton, PageHeader, SearchInput, Spinner, StatCard, cx } from '../components/ui'
import { PayModal } from '../components/forms'
import WhatsAppModal from '../components/WhatsAppModal'
import { t } from '../lib/i18n'

const categoryOf = (p) => p.subscription?.service?.category?.trim() || t('Other')
const total = (rows) => rows.reduce((t, p) => t + Number(p.amount || 0), 0)

/** Who owes what: every pending payment, grouped client by client, filterable by service type. */
export default function Dues() {
  const { data, loading, error, reload } = useFetch('/dues')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [frequency, setFrequency] = useState('')
  const [show, setShow] = useState('all') // all | overdue | week
  const [sort, setSort] = useState('overdue')
  const [paying, setPaying] = useState(null)
  const [wa, setWa] = useState(null) // { clientId, payment? }

  const all = useMemo(() => data || [], [data])

  // Service-type totals ignore the category filter so you can switch between types.
  const byCategory = useMemo(() => {
    const m = {}
    all.forEach((p) => { const k = categoryOf(p); m[k] = (m[k] || 0) + Number(p.amount) })
    return Object.entries(m).sort((a, b) => b[1] - a[1])
  }, [all])

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return all.filter((p) => {
      const d = daysFromToday(p.due_date)
      if (category && categoryOf(p) !== category) return false
      if (frequency && p.subscription?.billing_frequency !== frequency) return false
      if (show === 'overdue' && d >= 0) return false
      if (show === 'week' && d > 7) return false
      if (q && ![clientName(p.client), p.client?.name, p.client?.mobile, p.subscription?.title, p.subscription?.service?.name]
        .some((x) => String(x || '').toLowerCase().includes(q))) return false
      return true
    })
  }, [all, search, category, frequency, show])

  const clients = useMemo(() => {
    const m = new Map()
    rows.forEach((p) => {
      if (!m.has(p.client_id)) m.set(p.client_id, { client: p.client, items: [] })
      m.get(p.client_id).items.push(p)
    })
    const list = [...m.values()].map((g) => {
      const overdueItems = g.items.filter((p) => daysFromToday(p.due_date) < 0)
      return {
        ...g,
        remaining: total(g.items),
        overdue: total(overdueItems),
        oldestDays: overdueItems.length ? -Math.min(...overdueItems.map((p) => daysFromToday(p.due_date))) : 0,
        nextDue: g.items[0]?.due_date,
      }
    })
    const by = {
      overdue: (a, b) => b.overdue - a.overdue || b.remaining - a.remaining,
      amount: (a, b) => b.remaining - a.remaining,
      oldest: (a, b) => b.oldestDays - a.oldestDays || (a.nextDue < b.nextDue ? -1 : 1),
      name: (a, b) => clientName(a.client).localeCompare(clientName(b.client)),
    }[sort]
    return list.sort(by)
  }, [rows, sort])

  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  const overdueRows = all.filter((p) => daysFromToday(p.due_date) < 0)
  const weekRows = all.filter((p) => { const d = daysFromToday(p.due_date); return d >= 0 && d <= 7 })
  const clientCount = new Set(all.map((p) => p.client_id)).size
  const filtered = category || frequency || show !== 'all' || search

  return (
    <>
      <PageHeader title={t('Dues')} subtitle={t('Who owes you what, client by client and service by service.')} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard title={t('Total remaining')} value={money(total(all))} sub={t('{n} open payments', { n: all.length })} icon={Wallet} accent="amber" onClick={() => setShow('all')} />
        <StatCard title={t('Overdue')} value={money(total(overdueRows))} sub={t('{n} past due date', { n: overdueRows.length })} icon={AlertTriangle} accent="red" onClick={() => setShow('overdue')} />
        <StatCard title={t('Due in next 7 days')} value={money(total(weekRows))} sub={t('{n} payments', { n: weekRows.length })} icon={CalendarClock} accent="blue" onClick={() => setShow('week')} />
        <StatCard title={t('Clients with dues')} value={clientCount} icon={Users} accent="navy" />
      </div>

      {byCategory.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="self-center text-xs font-medium text-slate-500">{t('By service type:')}</span>
          {byCategory.map(([k, v]) => (
            <button key={k} type="button" onClick={() => setCategory(category === k ? '' : k)}
              className={cx('rounded-full border px-3 py-1 text-sm transition',
                category === k ? 'border-brand bg-brand-50 font-medium text-brand-600' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300')}>
              {k} <span className="font-semibold tabular-nums">{money(v)}</span>
            </button>
          ))}
        </div>
      )}

      <Card className="mt-4">
        <div className="flex flex-wrap gap-2 p-4">
          <SearchInput placeholder={t('Search client, mobile, service…')} value={search} onChange={(e) => setSearch(e.target.value)} />
          <FilterSelect value={show} onChange={(e) => setShow(e.target.value)}>
            <option value="all">{t('All dues')}</option>
            <option value="overdue">{t('Overdue only')}</option>
            <option value="week">{t('Overdue + next 7 days')}</option>
          </FilterSelect>
          <FilterSelect value={frequency} onChange={(e) => setFrequency(e.target.value)}>
            <option value="">{t('All billing types')}</option>
            {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{t(f.label)}</option>)}
          </FilterSelect>
          <FilterSelect value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="overdue">{t('Most overdue amount first')}</option>
            <option value="oldest">{t('Oldest due first')}</option>
            <option value="amount">{t('Highest remaining first')}</option>
            <option value="name">{t('Client name')}</option>
          </FilterSelect>
          {filtered && (
            <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setCategory(''); setFrequency(''); setShow('all') }}>{t('Clear filters')}</Button>
          )}
        </div>
        {filtered && (
          <div className="border-t border-slate-100 px-4 py-2 text-sm text-slate-600">
            {t('Showing {amount} from {n} clients', { amount: money(total(rows)), n: clients.length })}
          </div>
        )}
      </Card>

      {clients.length === 0 ? (
        <Card className="mt-4"><Empty icon={CheckCircle2} title={t(all.length ? 'No dues match these filters' : 'No dues: everyone has paid')} /></Card>
      ) : (
        <div className="mt-4 space-y-3">
          {clients.map((g) => (
            <Card key={g.client.id} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className={cx('grid size-10 shrink-0 place-items-center rounded-xl text-base font-semibold', g.overdue > 0 ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700')}>
                    {clientName(g.client)[0]}
                  </div>
                  <div className="min-w-0">
                    <Link to={`/clients/${g.client.id}`} className="block truncate font-semibold text-slate-900 hover:text-brand-600">{clientName(g.client)}</Link>
                    <div className="truncate text-xs text-slate-500">
                      {g.client.business_name ? `${g.client.name} · ` : ''}{g.client.mobile}
                      {g.oldestDays > 0 && <span className="font-medium text-red-600"> · {t('oldest {n} days overdue', { n: g.oldestDays })}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-lg font-semibold tabular-nums text-slate-900">{money(g.remaining)}</div>
                    <div className="text-xs tabular-nums">{g.overdue > 0 ? <span className="font-medium text-red-600">{t('{amount} overdue', { amount: money(g.overdue) })}</span> : <span className="text-slate-500">{t('not overdue yet')}</span>}</div>
                  </div>
                  <div className="flex gap-1">
                    <a href={`tel:${g.client.mobile}`} title={t('Call')} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Phone className="size-4" /></a>
                    <IconButton icon={MessageCircle} title={t('Send WhatsApp statement')} onClick={() => setWa({ clientId: g.client.id })} />
                  </div>
                </div>
              </div>
              <ul className="divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/40">
                {g.items.map((p) => {
                  const d = daysFromToday(p.due_date)
                  return (
                    <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-medium text-slate-800">{p.subscription?.title}</span>
                          <Badge>{categoryOf(p)}</Badge>
                          <Badge tone="violet">{freqLabel(p.subscription?.billing_frequency)}</Badge>
                          {p.balance_of_id && <Badge tone="amber">{t('Balance')}</Badge>}
                          {p.subscription?.status && p.subscription.status !== 'active' && <Badge tone="slate">{t('Service {status}', { status: t(p.subscription.status[0].toUpperCase() + p.subscription.status.slice(1)) })}</Badge>}
                        </div>
                        <div className="text-xs text-slate-500">
                          {p.period_label} · {t('due')} {fmtDate(p.due_date)}{' '}
                          <span className={d < 0 ? 'font-medium text-red-600' : d <= 7 ? 'font-medium text-amber-700' : ''}>
                            ({d < 0 ? t('{n} days overdue', { n: -d }) : d === 0 ? t('today') : t('in {n} days', { n: d })})
                          </span>
                        </div>
                      </div>
                      <div className="w-24 text-right text-sm font-semibold tabular-nums">{money(p.amount)}</div>
                      <div className="flex gap-1">
                        <IconButton icon={MessageCircle} title={t('WhatsApp this payment')} onClick={() => setWa({ clientId: g.client.id, payment: p })} />
                        <Button size="sm" icon={CheckCircle2} onClick={() => setPaying(p)}>{t('Receive')}</Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </Card>
          ))}
        </div>
      )}

      <PayModal payment={paying} onClose={() => setPaying(null)} onPaid={reload} />
      <WhatsAppModal clientId={wa?.clientId} payment={wa?.payment} onClose={() => setWa(null)} />
    </>
  )
}
