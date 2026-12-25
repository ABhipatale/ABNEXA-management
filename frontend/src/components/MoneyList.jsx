import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useActions } from '../lib/actions'
import { daysFromToday, dueText, fmtDate, modeLabel, money, todayISO } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { Badge, Button, ButtonSlot, Menu, Row, RowList } from './ui'

const dayTitle = (iso) => {
  const n = daysFromToday(iso)
  return n === 0 ? tr('Today') : n === -1 ? tr('Yesterday') : fmtDate(iso, { weekday: 'short', day: 'numeric', month: 'short', ...(iso.slice(0, 4) !== todayISO().slice(0, 4) && { year: 'numeric' }) })
}

/** Cashbook entries. Each opens the record it came from. */
export function MoneyList({ rows, grouped }) {
  const { open } = useActions()
  const [shown, setShown] = useState(100)
  const openRow = (r) => r.source === 'payment' ? open('receipt', { paymentId: r.id })
    : r.source === 'udhari' ? open('personPanel', { id: r.person_id })
      : open('transaction', { record: r.record })
  const row = (r) => (
    <Row key={r.key} onClick={() => openRow(r)} title={r.title} detail={r.detail || tr(r.kind === 'income' ? 'Other income' : 'Expense')}
      amount={`${r.direction === 'in' ? '+' : '-'}${money(r.amount)}`} amountClass={r.direction === 'in' ? 'text-emerald-700' : 'text-red-700'}
      amountNote={grouped ? modeLabel(r.mode) : `${dayTitle(r.date)}, ${modeLabel(r.mode)}`} />
  )
  const visible = rows.slice(0, shown)
  if (!grouped) return <RowList>{visible.map(row)}</RowList>

  const days = []
  visible.forEach((r) => { days.at(-1)?.date === r.date ? days.at(-1).rows.push(r) : days.push({ date: r.date, rows: [r] }) })
  return (
    <>
      {days.map((d) => (
        <section key={d.date}>
          <h3 className="border-y border-slate-100 bg-slate-50 px-4 py-1.5 text-xs font-medium text-slate-600 sm:px-5">{dayTitle(d.date)}</h3>
          <RowList>{d.rows.map(row)}</RowList>
        </section>
      ))}
      {rows.length > shown && <div className="border-t border-slate-100 p-3 text-center"><Button variant="secondary" size="sm" onClick={() => setShown(shown + 200)}>{tr('Show more ({n} left)', { n: rows.length - shown })}</Button></div>}
    </>
  )
}

/** Your own bills. Click one to pay it. */
export function BillList({ bills }) {
  const { open } = useActions()
  return (
    <RowList>
      {bills.map((b) => {
        const late = daysFromToday(b.due_on) < 0
        return (
          <Row key={b.id} onClick={() => open('payBill', { bill: b })} hint="Pay this bill" title={b.title}
            detail={[b.category !== b.title && tr(b.category), b.party].filter(Boolean).join(', ') || undefined}
            badges={b.repeats !== 'none' && <Badge>{tr(b.repeats === 'monthly' ? 'Every month' : 'Every year')}</Badge>}
            amount={money(b.amount)} amountNote={<span className={late ? 'font-medium text-red-700' : ''}>{late ? dueText(b.due_on) : `${fmtDate(b.due_on, { day: 'numeric', month: 'short' })}, ${dueText(b.due_on)}`}</span>}
            actions={<>
              <ButtonSlot><Button size="sm" variant="secondary" onClick={() => open('payBill', { bill: b })}>Pay</Button></ButtonSlot>
              <Menu items={[
                { label: 'Edit bill', icon: Pencil, onClick: () => open('transaction', { record: b }) },
                { label: 'Delete bill', icon: Trash2, danger: true, onClick: () => open('deleteTransaction', { record: b }) },
              ]} />
            </>} />
        )
      })}
    </RowList>
  )
}
