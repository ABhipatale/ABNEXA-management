import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useActions } from '../lib/actions'
import { useDebounced, useFetch } from '../lib/hooks'
import { clientName, dueText, fmtDate, money } from '../lib/format'
import { NAV } from '../lib/nav'
import { t as tr } from '../lib/i18n'
import { balanceText } from './MoneyForms'
import { Empty, ErrorBox, Modal, Row, RowList, SearchInput } from './ui'

const DO = [
  ['Receive payment', 'receive'], ['Add expense', 'expense'], ['Add udhari', 'udhari'], ['New work', 'newWork'], ['Bill a client once', 'bill'],
  ['Add client', 'client'], ['Add other income', 'income'], ['Log work', 'work'], ['Set balance', 'balance'],
]

/** Find a client, bill, person or expense, or jump to an action or page. */
export default function SearchModal({ onClose }) {
  const { open } = useActions()
  const nav = useNavigate()
  const [text, setText] = useState('')
  const q = useDebounced(text.trim(), 200)
  const { data, loading, error, reload } = useFetch(q ? '/search' : null, { q })
  const go = (fn) => () => { onClose(); fn() }
  const has = (s) => `${s} ${tr(s)}`.toLowerCase().includes(text.trim().toLowerCase())

  const actions = DO.filter(([l]) => has(l))
  const pages = text.trim() ? NAV.filter((n) => has(n.label)) : []
  const r = q && data ? data : { clients: [], dues: [], people: [], transactions: [] }
  const groups = [
    ['Clients', r.clients.map((c) => <Row key={c.id} onClick={go(() => open('clientPanel', { id: c.id }))} title={clientName(c)} detail={[c.business_name && c.name, c.mobile].filter(Boolean).join(', ')}
      amount={Number(c.pending_amount) > 0 ? money(c.pending_amount) : undefined} amountNote={tr('to pay')} />)],
    ['Bills and receipts', r.dues.map((p) => <Row key={p.id} onClick={go(() => (p.status === 'paid' ? open('receipt', { paymentId: p.id }) : open('receive', { payment: p })))} title={clientName(p.client)}
      detail={p.status === 'paid' ? p.receipt_no : [p.subscription?.title, tr('due {when}', { when: dueText(p.due_date) })].filter(Boolean).join(', ')} amount={money(p.amount)} amountNote={tr(p.status === 'paid' ? 'Paid' : 'Receive')} />)],
    ['Udhari', r.people.map((p) => <Row key={p.id} onClick={go(() => open('personPanel', { id: p.id }))} title={p.name} detail={p.mobile} amount={balanceText(p.balance)} />)],
    ['Expenses and income', r.transactions.map((t) => <Row key={t.id} onClick={go(() => open('transaction', { record: t }))} title={t.title} detail={t.paid_on ? fmtDate(t.paid_on) : tr('Due {date}', { date: fmtDate(t.due_on) })} amount={money(t.amount)} />)],
    ['Do', actions.map(([l, name]) => <Row key={name} onClick={go(() => open(name))} title={tr(l)} />)],
    ['Go to', pages.map((n) => <Row key={n.to} onClick={go(() => nav(n.to))} title={tr(n.label)} />)],
  ].filter(([, rows]) => rows.length)

  return (
    <Modal onClose={onClose} title="Search">
      <SearchInput className="sm:w-full" placeholder="Client, mobile, person, expense or receipt number" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="-mx-5 mt-3 h-[55vh] overflow-y-auto">
        {error && <ErrorBox error={error} onRetry={reload} />}
        {groups.map(([title, rows]) => (
          <section key={title} className="pb-2">
            <h3 className="px-4 py-1.5 text-xs font-medium text-slate-500 sm:px-5">{tr(title)}</h3>
            <RowList>{rows}</RowList>
          </section>
        ))}
        {!groups.length && !error && !(q && loading) && q === text.trim() && <Empty title={tr('Nothing found for "{text}"', { text: text.trim() })} />}
      </div>
    </Modal>
  )
}
