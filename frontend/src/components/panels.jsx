import { useState } from 'react'
import { MessageCircle, Pencil, Phone, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useActions } from '../lib/actions'
import { useFetch } from '../lib/hooks'
import { clientName, daysFromToday, dueText, fmtDate, modeLabel, money } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { waLink } from '../lib/whatsapp'
import ClientView from './ClientView'
import { BillList } from './MoneyList'
import { balanceText } from './MoneyForms'
import PaymentList from './PaymentList'
import PeopleList, { filterPeople } from './PeopleList'
import { Button, Drawer, Empty, ErrorBox, Menu, Row, RowList, Spinner, Tabs, cx, buttonClass } from './ui'

export function ClientPanel({ id, onClose }) {
  const nav = useNavigate()
  const [name, setName] = useState(tr('Client'))
  return (
    <Drawer title={name} onClose={onClose} actions={<Button size="sm" variant="ghost" onClick={() => { onClose(); nav(`/clients/${id}`) }}>Full page</Button>}>
      <ClientView id={id} onLoad={(c) => setName(clientName(c))} onGone={onClose} />
    </Drawer>
  )
}

/** Everything clients owe: `show` is overdue | week | all. */
export function DuesPanel({ show: initial = 'all', onClose }) {
  const { open } = useActions()
  const [show, setShow] = useState(initial)
  const { data, loading, error, reload } = useFetch('/dues')
  const days = (p) => daysFromToday(p.due_date)
  const sets = { overdue: (data || []).filter((p) => days(p) < 0), week: (data || []).filter((p) => days(p) >= 0 && days(p) <= 7), all: data || [] }
  const rows = sets[show]
  return (
    <Drawer title={tr('Clients owe you')} onClose={onClose}>
      <div className="px-4 sm:px-5"><Tabs value={show} onChange={setShow} tabs={[
        { value: 'overdue', label: 'Late', count: sets.overdue.length }, { value: 'week', label: 'Next 7 days', count: sets.week.length }, { value: 'all', label: 'All', count: sets.all.length },
      ]} /></div>
      {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : rows.length === 0 ? (
        <Empty title={show === 'overdue' ? 'Nobody is late' : 'Nothing due'} action={<Button variant="secondary" onClick={() => open('bill')}>Bill a client</Button>} />
      ) : (
        <>
          <p className="px-4 pt-4 text-sm text-slate-600 sm:px-5">{tr('Total')} <b className="font-semibold text-slate-900">{money(rows.reduce((t, p) => t + Number(p.amount), 0))}</b></p>
          <PaymentList payments={rows} />
        </>
      )}
    </Drawer>
  )
}

export function BillsPanel({ onClose }) {
  const { open } = useActions()
  const { data, loading, error, reload } = useFetch('/bills')
  return (
    <Drawer title={tr('Bills to pay')} onClose={onClose} actions={<Button size="sm" variant="secondary" onClick={() => open('expense', { paid: false })}>Add bill</Button>}>
      {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} />
        : data.length ? <BillList bills={data} /> : <Empty title="No bills to pay" hint="Add rent, salaries or renewals here and they show up before they are due." />}
    </Drawer>
  )
}

export function UdhariPanel({ show: initial = 'get', onClose }) {
  const { open } = useActions()
  const [show, setShow] = useState(initial)
  const { data, loading, error, reload } = useFetch('/udhari')
  const rows = filterPeople(data?.people || [], show)
  return (
    <Drawer title={tr('Udhari')} onClose={onClose} actions={<Button size="sm" variant="secondary" onClick={() => open('udhari', { type: show === 'give' ? 'got' : 'gave' })}>Add udhari</Button>}>
      <div className="px-4 sm:px-5"><Tabs value={show} onChange={setShow} tabs={[{ value: 'get', label: 'To get' }, { value: 'give', label: 'To return' }]} /></div>
      {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : rows.length ? <PeopleList people={rows} /> : <Empty title={show === 'get' ? 'Nobody owes you' : 'You owe nobody'} />}
    </Drawer>
  )
}

/** One person's udhari: balance on top, every entry with the running balance below. */
export function PersonPanel({ id, onClose }) {
  const { open } = useActions()
  const { data, loading, error, reload } = useFetch(`/udhari/people/${id}`)
  if (error?.status === 404) return <Drawer title={tr('Udhari')} onClose={onClose}><Empty title="This person was deleted" /></Drawer>
  const p = data?.person
  const b = p?.balance || 0
  const message = p && `Hello ${p.name},\n\n${b > 0 ? `This is a reminder that ${money(b)} is pending from your side.` : b < 0 ? `I have to return ${money(-b)} to you.` : 'Our account is settled.'}${b > 0 && p.settle_on ? ` We agreed on ${fmtDate(p.settle_on)}.` : ''}\n\nThank you,\n${data.issuer}`

  return (
    <Drawer title={p?.name || tr('Udhari')} onClose={onClose} actions={p && <Menu items={[
      { label: 'Edit person', icon: Pencil, onClick: () => open('editPerson', { person: p }) },
      { label: 'Delete person', icon: Trash2, danger: true, onClick: () => open('deletePerson', { person: p, onDone: onClose }) },
    ]} />}>
      {error ? <ErrorBox error={error} onRetry={reload} /> : loading && !data ? <Spinner /> : (
        <>
          <div className="border-b border-slate-200 px-4 py-5 sm:px-5">
            <div className="text-sm text-slate-600">{tr(b > 0 ? 'Owes you' : b < 0 ? 'You owe' : 'Balance')}</div>
            <div className={cx('text-3xl font-semibold tabular-nums tracking-tight', b > 0 ? 'text-emerald-700' : b < 0 ? 'text-red-700' : 'text-slate-900')}>{b === 0 ? tr('Settled') : money(Math.abs(b))}</div>
            {p.settle_on && b !== 0 && <div className="mt-1 text-sm text-slate-600">{tr('Promised for {date}', { date: fmtDate(p.settle_on) })} <span className={daysFromToday(p.settle_on) < 0 ? 'font-medium text-red-700' : ''}>({dueText(p.settle_on)})</span></div>}
            {p.notes && <p className="mt-2 text-sm text-slate-600">{p.notes}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="moneyOut" onClick={() => open('udhari', { person: p, type: 'gave' })}>You gave</Button>
              <Button variant="moneyIn" onClick={() => open('udhari', { person: p, type: 'got' })}>You got</Button>
              {b !== 0 && <Button variant="secondary" onClick={() => open('udhari', { person: p, type: b > 0 ? 'got' : 'gave', amount: Math.abs(b) })}>{tr('Settle {amount}', { amount: money(Math.abs(b)) })}</Button>}
              {p.mobile && <Button variant="secondary" icon={MessageCircle} onClick={() => window.open(waLink(p.mobile, message), '_blank', 'noopener')}>WhatsApp</Button>}
              {p.mobile && <a href={`tel:${p.mobile}`} className={buttonClass('secondary')}><Phone className="size-4" />{tr('Call')}</a>}
            </div>
          </div>
          <RowList>
            {data.entries.map((e) => (
              <Row key={e.id} onClick={() => open('udhari', { person: p, entry: e })} hint="Edit this entry"
                title={tr(e.type === 'gave' ? 'You gave' : 'You got')} detail={[fmtDate(e.entry_date), modeLabel(e.payment_mode), e.notes].filter(Boolean).join(', ')}
                amount={money(e.amount)} amountClass={e.type === 'gave' ? 'text-red-700' : 'text-emerald-700'} amountNote={balanceText(e.balance)} />
            ))}
          </RowList>
          {data.entries.length === 0 && <Empty title="No entries" />}
        </>
      )}
    </Drawer>
  )
}
