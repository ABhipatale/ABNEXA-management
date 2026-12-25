import { useState } from 'react'
import { Globe, Pencil, User } from 'lucide-react'
import { useActions } from '../lib/actions'
import { useFetch } from '../lib/hooks'
import { clientName, daysFromToday, dueText, fmtDate, freqLabel, money } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { Button, Card, Empty, ErrorBox, Figures, Menu, PageHeader, Row, RowList, SearchInput, Spinner, StatusBadge } from '../components/ui'

/** Bills per year, to put monthly and yearly plans on the same footing. */
const perYear = (s) => ({ monthly: 12, quarterly: 4, yearly: 1, custom: s.custom_interval_days ? 365 / s.custom_interval_days : 0 }[s.billing_frequency] ?? 0)
const hasCost = (s) => s.cost_price != null && s.cost_price !== ''

/** Hosting and domains you resell: when they renew, what you charge, what they cost you. */
export default function Hosting() {
  const { open } = useActions()
  const { data, loading, error, reload } = useFetch('/subscriptions', { hosting: 1 })
  const [search, setSearch] = useState('')
  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  const q = search.trim().toLowerCase()
  const rows = data.filter((s) => !q || [s.domain, s.title, s.provider, clientName(s.client)].some((x) => String(x || '').toLowerCase().includes(q)))
    .sort((a, b) => String(a.next_due_date || '9999').localeCompare(String(b.next_due_date || '9999')))
  const live = data.filter((s) => s.status === 'active')
  const year = (get) => Math.round(live.reduce((t, s) => t + get(s) * perYear(s), 0))
  const income = year((s) => Number(s.amount))
  const cost = year((s) => Number(s.cost_price || 0))
  const soon = live.filter((s) => s.next_due_date && daysFromToday(s.next_due_date) <= 30)
  const noCost = live.filter((s) => !hasCost(s)).length
  const add = <Button onClick={() => open('newWork', { defaults: { billing_frequency: 'yearly' } })}>Add hosting or domain</Button>

  return (
    <>
      <PageHeader title="Hosting and domains" subtitle="What you charge, what it costs you, and when it renews." actions={add} />
      <Figures items={[
        { label: 'Renewing in 30 days', value: soon.length, note: money(soon.reduce((t, s) => t + Number(s.amount), 0)) },
        { label: 'You charge per year', value: money(income) },
        { label: 'Your cost per year', value: money(cost), note: noCost ? tr('{n} without a cost', { n: noCost }) : undefined },
        { label: 'Profit per year', value: money(income - cost), tone: income < cost ? 'red' : 'green' },
      ]} />
      <Card className="mt-4 overflow-hidden">
        {data.length === 0 ? <Empty icon={Globe} title="No hosting or domains yet" hint="Services with hosting or domain in their name or type show up here, and any service with a domain name." action={add} /> : (
          <>
            <div className="border-b border-slate-200 px-4 py-3 sm:px-5"><SearchInput placeholder="Search domain, client or provider" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            {rows.length === 0 ? <Empty title="Nothing matches" /> : (
              <RowList>
                {rows.map((s) => {
                  const gain = Number(s.amount) - Number(s.cost_price || 0)
                  const late = s.next_due_date && daysFromToday(s.next_due_date) < 0
                  return (
                    <Row key={s.id} onClick={() => open('subscription', { subscription: s })} hint="Edit service" title={s.domain || s.title}
                      detail={<>{[clientName(s.client), s.domain && s.title, s.provider].filter(Boolean).join(', ')}{s.next_due_date && <span className={late ? 'block font-medium text-red-700' : 'block'}>{tr('renews {date}, {when}', { date: fmtDate(s.next_due_date), when: dueText(s.next_due_date) })}</span>}</>}
                      badges={s.status !== 'active' && <StatusBadge status={s.status} />}
                      amount={money(s.amount)} amountNote={<>{freqLabel(s.billing_frequency)}<span className={`block ${gain < 0 ? 'font-medium text-red-700' : ''}`}>{hasCost(s) ? tr(gain < 0 ? 'loss {amount}' : 'profit {amount}', { amount: money(Math.abs(gain)) }) : tr('cost not set')}</span></>}
                      actions={<Menu items={[
                        { label: 'Edit service', icon: Pencil, onClick: () => open('subscription', { subscription: s }) },
                        { label: 'Open client', icon: User, onClick: () => open('clientPanel', { id: s.client_id }) },
                      ]} />} />
                  )
                })}
              </RowList>
            )}
          </>
        )}
      </Card>
    </>
  )
}
