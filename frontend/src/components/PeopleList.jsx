import { useActions } from '../lib/actions'
import { daysFromToday, dueText, fmtDate, money } from '../lib/format'
import { Button, ButtonSlot, Row, RowList } from './ui'

/** show: open (not settled) | get | give | settled */
export function filterPeople(people, show, search = '') {
  const q = search.trim().toLowerCase()
  return people
    .filter((p) => ({ open: p.balance !== 0, get: p.balance > 0, give: p.balance < 0, settled: p.balance === 0 })[show])
    .filter((p) => !q || `${p.name} ${p.mobile || ''}`.toLowerCase().includes(q))
    .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance))
}

export default function PeopleList({ people }) {
  const { open } = useActions()
  const anyOpen = people.some((p) => p.balance !== 0)
  return (
    <RowList>
      {people.map((p) => {
        const b = p.balance
        return (
          <Row key={p.id} onClick={() => open('personPanel', { id: p.id })} title={p.name}
            detail={p.settle_on && b !== 0 ? <>Promised <span className={daysFromToday(p.settle_on) < 0 ? 'font-medium text-red-700' : ''}>{dueText(p.settle_on)}</span></> : p.last_entry_on ? `Last entry ${fmtDate(p.last_entry_on)}` : 'No entries'}
            amount={b === 0 ? 'Settled' : money(Math.abs(b))} amountClass={b > 0 ? 'text-emerald-700' : b < 0 ? 'text-red-700' : 'text-slate-500'} amountNote={b > 0 ? 'you will get' : b < 0 ? 'you owe' : undefined}
            actions={anyOpen && <ButtonSlot>{b !== 0 && <Button size="sm" variant="secondary" onClick={() => open('udhari', { person: p, type: b > 0 ? 'got' : 'gave' })}>{b > 0 ? 'Received' : 'Returned'}</Button>}</ButtonSlot>} />
        )
      })}
    </RowList>
  )
}
