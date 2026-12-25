import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CheckCircle2, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useActions } from '../lib/actions'
import { useFetch } from '../lib/hooks'
import { clientName, daysFromToday, dueText, fmtDate, money, moneyCompact } from '../lib/format'
import { t as tr, tn } from '../lib/i18n'
import { waLink } from '../lib/whatsapp'
import { Button, ButtonSlot, Card, CardHeader, Empty, ErrorBox, Figures, IconButton, IconSlot, Row, RowList, Spinner } from '../components/ui'
import { MoneyList } from '../components/MoneyList'
import PaymentCalendar from '../components/PaymentCalendar'

const GREEN = '#047857'
const NAVY = '#0f172a'
const axis = { tick: { fontSize: 12, fill: '#64748b' }, axisLine: false, tickLine: false }
const tip = { formatter: (v) => money(v), contentStyle: { borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 } }

function RevenueChart({ data }) {
  return (
    <Card>
      <CardHeader title="Monthly revenue" subtitle="Client payments received, last 12 months" />
      <div className="h-64 px-2 pb-3 pt-4 sm:px-3">
        <ResponsiveContainer>
          <AreaChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 0 }} accessibilityLayer>
            <defs><linearGradient id="revenue" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={GREEN} stopOpacity={0.25} /><stop offset="100%" stopColor={GREEN} stopOpacity={0.02} /></linearGradient></defs>
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="label" {...axis} minTickGap={8} />
            <YAxis {...axis} tickFormatter={moneyCompact} width={52} />
            <Tooltip {...tip} />
            <Area type="monotone" dataKey="revenue" name={tr('Received')} stroke={GREEN} strokeWidth={2.5} fill="url(#revenue)" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function MethodChart({ methods }) {
  const parts = [{ name: tr('Online'), value: methods.online, color: GREEN }, { name: tr('Offline'), value: methods.offline, color: NAVY }]
  const total = methods.online + methods.offline
  return (
    <Card>
      <CardHeader title="Online vs offline" subtitle="All client payments received" />
      {total === 0 ? <Empty title="No payments yet" /> : (
        <div className="px-4 pb-4 pt-2 sm:px-5">
          <div className="h-44">
            <ResponsiveContainer>
              <PieChart accessibilityLayer>
                <Pie data={parts} dataKey="value" innerRadius={50} outerRadius={78} paddingAngle={methods.online && methods.offline ? 3 : 0} stroke="none" isAnimationActive={false}>
                  {parts.map((p) => <Cell key={p.name} fill={p.color} />)}
                </Pie>
                <Tooltip {...tip} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            {parts.map((p) => (
              <div key={p.name}>
                <dt className="flex items-center gap-1.5 text-slate-600"><span className="size-2.5 rounded-sm" style={{ background: p.color }} />{p.name} {Math.round((p.value / total) * 100)}%</dt>
                <dd className="mt-0.5 font-medium tabular-nums">{money(p.value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Card>
  )
}

const late = (iso) => <span className={daysFromToday(iso) < 0 ? 'font-medium text-red-700' : ''}>{dueText(iso)}</span>
const rowActions = (button, icon) => <><ButtonSlot>{button}</ButtonSlot><IconSlot>{icon}</IconSlot></>

export default function Dashboard() {
  const { data: d, loading, error, reload } = useFetch('/dashboard')
  const { open } = useActions()
  if (loading && !d) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  const { month: m, balance, dues, bills, udhari, business } = d
  const lateCount = d.late.dues.length + d.late.bills.length + d.late.udhari.length
  const duesRow = (p) => (
    <Row key={`d${p.id}`} onClick={() => open('receive', { payment: p })} hint="Receive this payment" title={clientName(p.client)} detail={p.subscription?.title}
      amount={money(p.amount)} amountNote={late(p.due_date)}
      actions={rowActions(
        <Button size="sm" variant="moneyIn" onClick={() => open('receive', { payment: p })}>Receive</Button>,
        <IconButton icon={MessageCircle} title={tr('Remind {name} on WhatsApp', { name: clientName(p.client) })} onClick={() => open('whatsapp', { clientId: p.client_id, payment: p })} />,
      )} />
  )
  const billRow = (b) => (
    <Row key={`b${b.id}`} onClick={() => open('payBill', { bill: b })} hint="Pay this bill" title={b.title} detail={b.party ? tr('Your bill, to {name}', { name: b.party }) : tr('Your bill')}
      amount={money(b.amount)} amountNote={late(b.due_on)} actions={rowActions(<Button size="sm" variant="secondary" onClick={() => open('payBill', { bill: b })}>Pay</Button>)} />
  )
  const coming = [...d.coming.dues.map((p) => [p.due_date, duesRow(p)]), ...d.coming.bills.map((b) => [b.due_on, billRow(b)])].sort((a, b) => a[0].localeCompare(b[0]))

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight max-lg:sr-only">{tr('Home')}</h1>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <Button onClick={() => open('receive')}>Receive payment</Button>
          <Button variant="secondary" onClick={() => open('expense')}>Add expense</Button>
          <Button variant="secondary" onClick={() => open('udhari')}>Add udhari</Button>
          <Button variant="secondary" onClick={() => open('newWork')}>New work</Button>
        </div>
      </div>

      <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="flex min-w-0 flex-col">
            <CardHeader title="This month" action={<Link to="/money" className="text-sm font-medium text-brand hover:underline">{tr('Open cashbook')}</Link>} />
            <dl className="grid grid-cols-3 gap-3 px-4 pt-3 sm:px-5">
              {[['Earned', m.clients + m.other_income, 'text-emerald-700'], ['Spent', m.expense, 'text-slate-900'], [m.profit < 0 ? 'Loss' : 'Profit', Math.abs(m.profit), m.profit < 0 ? 'text-red-700' : 'text-slate-900']].map(([l, v, cls]) => (
                <div key={l}><dt className="text-[13px] text-slate-600">{tr(l)}</dt><dd className={`mt-0.5 text-lg font-semibold tabular-nums tracking-tight sm:text-2xl ${cls}`}>{money(v)}</dd></div>
              ))}
            </dl>
            <div className="h-52 px-2 lg:h-auto lg:min-h-52 lg:flex-1 pb-3 pt-4 sm:px-3">
              <ResponsiveContainer>
                <BarChart data={d.trend} barGap={2} accessibilityLayer>
                  <CartesianGrid vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={moneyCompact} width={52} />
                  <Tooltip formatter={(v) => money(v)} cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }} />
                  <Legend itemSorter={null} iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span className="text-slate-600">{v}</span>} />
                  <Bar dataKey="income" name={tr('Earned')} fill="#047857" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                  <Bar dataKey="expense" name={tr('Spent')} fill="#94a3b8" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        <div className="flex min-w-0 flex-col gap-4 max-lg:order-first">
          <Card>
            <CardHeader title="Balance" action={<button type="button" className="text-sm font-medium text-brand hover:underline" onClick={() => open('balance', { balance })}>{tr(balance ? 'Update' : 'Set')}</button>} />
            {balance ? (
              <div className="px-4 pb-4 pt-1 sm:px-5">
                <div className={`text-3xl font-semibold tabular-nums tracking-tight ${balance.total < 0 ? 'text-red-700' : 'text-slate-900'}`}>{money(balance.total)}</div>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-slate-600">{tr('Cash')}</dt><dd className="font-medium tabular-nums">{money(balance.cash)}</dd></div>
                  <div><dt className="text-slate-600">{tr('Bank and UPI')}</dt><dd className="font-medium tabular-nums">{money(balance.bank)}</dd></div>
                </dl>
              </div>
            ) : <p className="px-4 pb-4 pt-2 text-sm text-slate-600 sm:px-5">{tr('Enter your cash and bank amount once. The app keeps it up to date after that.')}</p>}
          </Card>

          <Card className="overflow-hidden">
            <RowList>
              <Row title={tr('Clients owe you')} detail={dues.overdue_total > 0 ? <span className="text-red-700">{tr('{amount} late', { amount: money(dues.overdue_total) })}</span> : tr('{n} unpaid', { n: dues.pending_count })} amount={money(dues.pending_total)} onClick={() => open('duesPanel', { show: dues.overdue_count ? 'overdue' : 'all' })} />
              <Row title={tr('Udhari to get')} detail={udhari.get_count ? tn(udhari.get_count, 'from {n} person', 'from {n} people') : undefined} amount={money(udhari.to_get)} onClick={() => open('udhariPanel', { show: 'get' })} />
              <Row title={tr('Udhari to return')} detail={udhari.give_count ? tn(udhari.give_count, 'to {n} person', 'to {n} people') : undefined} amount={money(udhari.to_give)} onClick={() => open('udhariPanel', { show: 'give' })} />
              <Row title={tr('Bills to pay')} detail={bills.overdue_total > 0 ? <span className="text-red-700">{tr('{amount} late', { amount: money(bills.overdue_total) })}</span> : tr('next 30 days')} amount={money(bills.total)} onClick={() => open('billsPanel')} />
            </RowList>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 max-lg:order-last lg:grid-cols-[minmax(0,1fr)_320px]">
        <RevenueChart data={d.revenue} />
        <MethodChart methods={d.methods} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader title="Needs your attention" action={dues.overdue_count > d.late.dues.length && <button type="button" className="text-sm font-medium text-brand hover:underline" onClick={() => open('duesPanel', { show: 'overdue' })}>{tr('All {n} late', { n: dues.overdue_count })}</button>} />
            {lateCount === 0 ? <p className="flex items-center gap-2 px-4 py-5 text-sm text-slate-600 sm:px-5"><CheckCircle2 className="size-4 text-brand" />{tr('Nothing is late.')}</p> : (
              <RowList className="mt-2">
                {d.late.dues.map(duesRow)}
                {d.late.bills.map(billRow)}
                {d.late.udhari.map((p) => (
                  <Row key={`u${p.id}`} onClick={() => open('personPanel', { id: p.id })} title={p.name} detail={tr(p.balance > 0 ? 'Udhari, promised to return' : 'Udhari, you promised to return')}
                    amount={money(Math.abs(p.balance))} amountNote={late(p.settle_on)}
                    actions={rowActions(
                      <Button size="sm" variant={p.balance > 0 ? 'moneyIn' : 'secondary'} onClick={() => open('udhari', { person: p, type: p.balance > 0 ? 'got' : 'gave', amount: Math.abs(p.balance) })}>{p.balance > 0 ? 'Receive' : 'Pay'}</Button>,
                      p.mobile && p.balance > 0 && <IconButton icon={MessageCircle} title={tr('Remind {name} on WhatsApp', { name: p.name })} onClick={() => window.open(waLink(p.mobile, `Hello ${p.name}, this is a reminder that ${money(p.balance)} is pending from your side.`), '_blank', 'noopener')} />,
                    )} />
                ))}
              </RowList>
            )}
          </Card>

          {coming.length > 0 && (
            <Card>
              <CardHeader title="Next 14 days" />
              <RowList className="mt-2">{coming.map(([, row]) => row)}</RowList>
            </Card>
          )}

          <PaymentCalendar />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="max-lg:hidden">
            <CardHeader title="Recent" action={<Link to="/money" className="text-sm font-medium text-brand hover:underline">{tr('See all')}</Link>} />
            {d.recent.length ? <div className="mt-2"><MoneyList rows={d.recent} /></div> : <Empty title="No money recorded yet" />}
          </Card>

          {d.expiring.length > 0 && (
            <Card className="max-lg:hidden">
              <CardHeader title="Services ending soon" />
              <RowList className="mt-2">
                {d.expiring.map((s) => <Row key={s.id} onClick={() => open('subscription', { subscription: s })} title={s.title} detail={clientName(s.client)} amount={fmtDate(s.end_date, { day: 'numeric', month: 'short' })} />)}
              </RowList>
            </Card>
          )}
        </div>
      </div>
      </div>

      <Figures className="mt-4" items={[
        { label: 'Active clients', value: business.active_clients }, { label: 'Active services', value: business.active_services },
        { label: 'Fixed income per month', value: money(business.mrr), note: 'all repeating plans, averaged' },
      ]} />
    </>
  )
}
