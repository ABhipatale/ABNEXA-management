import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, Globe, IndianRupee, Pencil, TrendingUp } from 'lucide-react'
import { useFetch } from '../lib/hooks'
import { clientName, daysFromToday, fmtDate, freqLabel, money } from '../lib/format'
import { t } from '../lib/i18n'
import { Badge, Card, Empty, ErrorBox, IconButton, PageHeader, SearchInput, Spinner, StatCard, StatusBadge, Table, Td, Th } from '../components/ui'
import { SubscriptionModal } from '../components/forms'

/** Billing periods per year, to put monthly / yearly plans on the same footing. */
const perYear = (s) => ({ monthly: 12, quarterly: 4, yearly: 1, custom: s.custom_interval_days ? 365 / s.custom_interval_days : 0 }[s.billing_frequency] ?? 0)

/** Hosting and domains you resell: renewal dates, what you charge, what it costs you, and the profit. */
export default function Hosting() {
  const { data, loading, error, reload } = useFetch('/subscriptions', { hosting: 1 })
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data || [])
      .filter((s) => !q || [s.domain, s.title, s.provider, clientName(s.client)].some((x) => String(x || '').toLowerCase().includes(q)))
      .sort((a, b) => String(a.next_due_date || '9999').localeCompare(String(b.next_due_date || '9999')))
  }, [data, search])

  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  const live = rows.filter((s) => s.status === 'active')
  const income = live.reduce((x, s) => x + Number(s.amount) * perYear(s), 0)
  const cost = live.reduce((x, s) => x + Number(s.cost_price || 0) * perYear(s), 0)
  const soon = live.filter((s) => s.next_due_date && daysFromToday(s.next_due_date) <= 30)

  return (
    <>
      <PageHeader title={t('Hosting & Domains')} subtitle={t('Every hosting and domain you resell: renewal dates, what you charge, what it costs you.')} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard title={t('Renewals in 30 days')} value={soon.length} sub={money(soon.reduce((x, s) => x + Number(s.amount), 0))} icon={CalendarClock} accent="amber" />
        <StatCard title={t('Yearly income')} value={money(income)} icon={IndianRupee} />
        <StatCard title={t('Yearly cost')} value={money(cost)} icon={Globe} accent="blue" />
        <StatCard title={t('Yearly profit')} value={money(income - cost)} icon={TrendingUp} accent="violet" />
      </div>

      <Card className="mt-4">
        <div className="p-4"><SearchInput placeholder={t('Search')} value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        {rows.length === 0 ? (
          <Empty icon={Globe} title={t('No hosting or domains yet')} hint={t('Give a service the type "Hosting & Domain", or fill in a domain name.')} />
        ) : (
          <Table>
            <thead className="border-y border-slate-100 bg-slate-50/60">
              <tr><Th>{t('Domain')}</Th><Th>{t('Client')}</Th><Th>{t('Provider')}</Th><Th>{t('Renewal')}</Th><Th className="text-right">{t('Charged')}</Th><Th className="text-right">{t('Cost')}</Th><Th className="text-right">{t('Profit')}</Th><Th>{t('Payment')}</Th><Th /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((s) => {
                const d = s.next_due_date ? daysFromToday(s.next_due_date) : null
                const hasCost = s.cost_price !== null && s.cost_price !== undefined && s.cost_price !== ''
                return (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <Td>
                      <div className="font-medium text-slate-900">{s.domain || '—'}</div>
                      <div className="text-xs text-slate-500">{s.title}</div>
                    </Td>
                    <Td><Link to={`/clients/${s.client_id}`} className="hover:text-brand-600">{clientName(s.client)}</Link></Td>
                    <Td className="text-slate-600">{s.provider || '—'}</Td>
                    <Td className="whitespace-nowrap">
                      {s.next_due_date ? (
                        <>
                          <div>{fmtDate(s.next_due_date)}</div>
                          <div className={`text-xs ${d < 0 ? 'font-medium text-red-600' : d <= 30 ? 'font-medium text-amber-700' : 'text-slate-500'}`}>
                            {d < 0 ? t('Expired {n} days ago', { n: -d }) : `${d} ${t('days left')}`}
                          </div>
                        </>
                      ) : '—'}
                      {s.status !== 'active' && <Badge className="mt-1">{t(s.status[0].toUpperCase() + s.status.slice(1))}</Badge>}
                    </Td>
                    <Td className="text-right tabular-nums">{money(s.amount)}<div className="text-xs text-slate-500">{freqLabel(s.billing_frequency)}</div></Td>
                    <Td className="text-right tabular-nums">{hasCost ? money(s.cost_price) : <span className="text-xs text-slate-400">{t('cost not set')}</span>}</Td>
                    <Td className={`text-right font-medium tabular-nums ${hasCost && Number(s.amount) - Number(s.cost_price) < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{hasCost ? money(Number(s.amount) - Number(s.cost_price)) : '—'}</Td>
                    <Td>{s.status === 'active' ? <StatusBadge status={s.payment_status} /> : '—'}</Td>
                    <Td className="text-right"><IconButton icon={Pencil} title={t('Edit')} onClick={() => setEditing(s)} /></Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </Card>
      <SubscriptionModal open={!!editing} subscription={editing} onClose={() => setEditing(null)} onSaved={reload} />
    </>
  )
}
