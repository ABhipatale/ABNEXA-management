import { Link, useNavigate } from 'react-router-dom'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  AlertTriangle, Banknote, CalendarClock, CheckCircle2, CircleDollarSign, Clock, Globe, Hourglass, Plus, Repeat, Store, TrendingUp,
  UserPlus, Users, Wrench, Zap,
} from 'lucide-react'
import { useFetch } from '../lib/hooks'
import { clientName, fmtDate, money, moneyCompact, relativeDue } from '../lib/format'
import { Button, Card, CardHeader, Empty, ErrorBox, PageHeader, Spinner, StatCard, StatusBadge } from '../components/ui'
import PaymentCalendar from '../components/PaymentCalendar'
import { useAuth } from '../auth'
import { t } from '../lib/i18n'
import { openNewWork } from '../components/Layout'

const GREEN = '#10b981'
const NAVY = '#0f172a'
const tip = { contentStyle: { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }, formatter: (v) => money(v) }
const axis = { tick: { fontSize: 11, fill: '#94a3b8' }, axisLine: false, tickLine: false }

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch('/dashboard')
  const { user } = useAuth()
  const nav = useNavigate()

  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  const { stats: s, charts, upcoming_renewals, top_dues = [], expiring_services, recent_activities } = data
  const hour = new Date().getHours()
  const greeting = t(hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening')
  const methodData = [{ name: 'Online', value: s.online_revenue }, { name: 'Offline', value: s.offline_revenue }]

  return (
    <>
      <PageHeader
        title={`${greeting}, ${user.name.split(' ')[0]}`}
        subtitle={s.overdue_count ? t('{n} overdue payments need attention ({amount}).', { n: s.overdue_count, amount: money(s.overdue_total) }) : t('You are all caught up — no overdue payments.')}
        actions={
          <>
            <Button variant="secondary" icon={UserPlus} onClick={() => nav('/clients?new=1')}>{t('Add client')}</Button>
            <Button variant="secondary" icon={Wrench} onClick={() => nav('/work-history?new=1')}>{t('Log work')}</Button>
            <Button variant="secondary" icon={Zap} onClick={() => nav('/dues')}>{t('Record a payment')}</Button>
            <Button icon={Repeat} onClick={openNewWork}>{t('New work')}</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <StatCard title={t('Total clients')} value={s.total_clients} sub={t('{n} active', { n: s.active_clients })} icon={Users} accent="navy" onClick={() => nav('/clients')} />
        <StatCard title={t('Active services')} value={s.active_services} icon={Repeat} accent="blue" onClick={() => nav('/subscriptions')} />
        <StatCard title={t('Monthly recurring (MRR)')} value={money(s.mrr)} sub={`ARR ${moneyCompact(s.arr)}`} icon={TrendingUp} />
        <StatCard title={t('Revenue this year')} value={money(s.revenue_this_year)} sub={t('This month {amount}', { amount: money(s.revenue_this_month) })} icon={CircleDollarSign} />
        <StatCard title={t('Total collected')} value={money(s.total_collected)} icon={CheckCircle2} />
        <StatCard title={t('Total remaining')} value={money(s.pending_total)} sub={t('{n} open payments', { n: s.pending_count })} icon={Hourglass} accent="amber" onClick={() => nav('/dues')} />
        <StatCard title={t('Overdue payments')} value={money(s.overdue_total)} sub={t('{n} payments', { n: s.overdue_count })} icon={AlertTriangle} accent="red" onClick={() => nav('/dues')} />
        <StatCard title={t("Today's collections")} value={money(s.todays_collection)} icon={Banknote} />
        <StatCard title={t('Upcoming renewals')} value={s.upcoming_renewals_count} sub={t('{amount} in 30 days', { amount: money(s.upcoming_renewals_amount) })} icon={CalendarClock} accent="amber" onClick={() => nav('/dues')} />
        <StatCard title={t('Expiring services')} value={s.expiring_count} sub={t('ending in 30 days')} icon={Clock} accent="red" onClick={() => nav('/subscriptions')} />
        <StatCard title={t('Online revenue')} value={money(s.online_revenue)} icon={Globe} accent="violet" />
        <StatCard title={t('Offline revenue')} value={money(s.offline_revenue)} icon={Store} accent="blue" />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={t('Monthly revenue')} subtitle={t('Collected over the last 12 months')} />
          <div className="h-64 p-3">
            <ResponsiveContainer>
              <AreaChart data={charts.monthly}>
                <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={GREEN} stopOpacity={0.35} /><stop offset="100%" stopColor={GREEN} stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" {...axis} />
                <YAxis {...axis} tickFormatter={moneyCompact} width={48} />
                <Tooltip {...tip} />
                <Area type="monotone" dataKey="revenue" name={t('Revenue')} stroke={GREEN} strokeWidth={2.5} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title={t('Online vs offline')} subtitle={t('All confirmed payments')} />
          <div className="h-64 p-3">
            {s.total_collected === 0 ? <Empty title={t('No payments yet')} /> : (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={methodData} dataKey="value" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none">
                    <Cell fill={GREEN} /><Cell fill={NAVY} />
                  </Pie>
                  <Tooltip {...tip} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={t('Payment collection')} subtitle={t('Expected vs collected, last 6 months')} />
          <div className="h-64 p-3">
            <ResponsiveContainer>
              <BarChart data={charts.collection} barGap={4}>
                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" {...axis} />
                <YAxis {...axis} tickFormatter={moneyCompact} width={48} />
                <Tooltip {...tip} cursor={{ fill: '#f8fafc' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="expected" name={t('Expected')} fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="collected" name={t('Collected')} fill={GREEN} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title={t('Yearly revenue')} subtitle={t('Last 5 years')} />
          <div className="h-64 p-3">
            <ResponsiveContainer>
              <BarChart data={charts.yearly}>
                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" {...axis} />
                <YAxis {...axis} tickFormatter={moneyCompact} width={48} />
                <Tooltip {...tip} cursor={{ fill: '#f8fafc' }} />
                <Bar dataKey="revenue" name="Revenue" fill={NAVY} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title={t('Who owes you')} subtitle={t('Clients with the most dues')} action={<Link to="/dues" className="text-xs font-medium text-brand-600">{t('All dues')}</Link>} />
          {top_dues.length === 0 ? <Empty title={t('No dues: everyone has paid')} icon={CheckCircle2} /> : (
            <ul className="divide-y divide-slate-100 p-2">
              {top_dues.map((d) => (
                <li key={d.client_id}>
                  <Link to={`/clients/${d.client_id}`} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 hover:bg-slate-50">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{d.client}</div>
                      <div className="truncate text-xs text-slate-500">
                        {t('{n} open payments', { n: d.items })}
                        {d.overdue > 0 ? <span className="text-red-600"> · {t('{amount} overdue', { amount: money(d.overdue) })}</span> : ` · ${t('next due {date}', { date: fmtDate(d.oldest_due) })}`}
                      </div>
                    </div>
                    <div className="text-sm font-semibold tabular-nums">{money(d.remaining)}</div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title={t('Upcoming renewals')} subtitle={t('Next 30 days')} action={<Link to="/dues" className="text-xs font-medium text-brand-600">{t('View all')}</Link>} />
          {upcoming_renewals.length === 0 ? <Empty title={t('Nothing due soon')} /> : (
            <ul className="divide-y divide-slate-100 p-2">
              {upcoming_renewals.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{clientName(p.client)}</div>
                    <div className="truncate text-xs text-slate-500">{p.subscription?.title} · {fmtDate(p.due_date)} ({relativeDue(p.due_date)})</div>
                  </div>
                  <div className="text-sm font-semibold tabular-nums">{money(p.amount)}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title={t('Expiring services')} subtitle={t('Ending within 30 days')} />
          {expiring_services.length === 0 ? <Empty title={t('No services expiring')} /> : (
            <ul className="divide-y divide-slate-100 p-2">
              {expiring_services.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{x.title}</div>
                    <div className="truncate text-xs text-slate-500">{clientName(x.client)}</div>
                  </div>
                  <div className="text-xs font-medium text-amber-700">{fmtDate(x.end_date)}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <PaymentCalendar />
        <Card>
          <CardHeader title={t('Recent activity')} subtitle={t('Payments and work')} />
          {recent_activities.length === 0 ? <Empty title={t('No activity yet')} /> : (
            <ul className="divide-y divide-slate-100 p-2">
              {recent_activities.map((a, i) => (
                <li key={i} className="flex items-start gap-3 px-3 py-2.5">
                  <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full ${a.kind === 'payment' ? 'bg-emerald-50 text-emerald-600' : 'bg-sky-50 text-sky-600'}`}>
                    {a.kind === 'payment' ? <Banknote className="size-4" /> : <Wrench className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{a.title}</div>
                    <div className="truncate text-xs text-slate-500"><Link to={`/clients/${a.client_id}`} className="hover:underline">{a.client}</Link> · {fmtDate(a.date)}</div>
                  </div>
                  {a.amount != null ? <span className="text-sm font-semibold text-emerald-600">+{money(a.amount)}</span> : <StatusBadge status={a.status} />}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
