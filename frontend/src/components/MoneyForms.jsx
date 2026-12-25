import { useMemo, useState } from 'react'
import { api } from '../lib/api'
import { useActions } from '../lib/actions'
import { useFetch, useForm, useSubmit } from '../lib/hooks'
import { clientName, dueText, daysFromToday, fmtDate, money, todayISO } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { ModePicker } from './forms'
import { Button, Empty, ErrorBox, Input, Modal, Row, RowList, SearchInput, Segmented, Select, Spinner, Textarea, useToast } from './ui'

export const EXPENSE_CATEGORIES = ['Salary', 'Freelancer', 'Rent', 'Software & tools', 'Hosting & domains', 'Internet & phone', 'Marketing', 'Travel', 'Food', 'Office', 'Equipment', 'Tax & fees', 'Loan / EMI', 'Other']
const INCOME_CATEGORIES = ['One-off work', 'Commission', 'Refund', 'Interest', 'Investment', 'Other income']

/** An expense, a bill to pay later, or income that is not from a client bill. */
export function TransactionModal({ record, type = 'out', paid = true, onClose, onSaved }) {
  const toast = useToast()
  const { open } = useActions()
  const clients = useFetch('/clients')
  const form = useForm(record ? {
    type: record.type, paid: !!record.paid_on, amount: record.amount, category: record.category, date: record.paid_on || record.due_on,
    title: record.title === record.category ? '' : record.title, party: record.party || '', client_id: record.client_id || '',
    payment_mode: record.payment_mode || 'upi', repeats: record.repeats, notes: record.notes || '',
  } : { type, paid, amount: '', category: '', date: todayISO(), title: '', party: '', client_id: '', payment_mode: 'upi', repeats: 'none', notes: '' })
  const [busy, run] = useSubmit(form, toast)
  const f = form.values
  const out = f.type === 'out'
  const isPaid = !out || f.paid

  const save = () => run(
    () => {
      const body = { ...f, paid: isPaid }
      return record ? api.put(`/transactions/${record.id}`, body) : api.post('/transactions', body)
    },
    record ? 'Changes saved' : !out ? 'Income added' : isPaid ? 'Expense added' : 'Bill added',
    (res) => { onSaved?.(res); onClose() },
  )

  return (
    <Modal onClose={onClose} onSubmit={save} title={record ? tr('Edit {name}', { name: record.title }) : out ? 'Add expense' : 'Add other income'}
      footer={
        <>
          {record && <Button variant="dangerGhost" className="mr-auto" onClick={() => open('deleteTransaction', { record, onDone: onClose })}>Delete</Button>}
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>{record ? 'Save changes' : !out ? 'Add income' : isPaid ? 'Add expense' : 'Add bill'}</Button>
        </>
      }>
      <div className="space-y-4">
        {out && (
          <Segmented options={[{ value: true, label: 'Already paid' }, { value: false, label: 'Not paid yet' }]} label="Payment" value={f.paid} onChange={(v) => form.set('paid', v)} />
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Amount (₹) *" type="number" step="0.01" inputMode="decimal" data-autofocus {...form.bind('amount')} />
          <Input label={isPaid ? (out ? 'Date paid' : 'Date received') : 'Due date'} type="date" max={isPaid ? todayISO() : undefined} {...form.bind('date')} />
          <Select label="Category" {...form.bind('category')}>
            <option value="">{tr('Choose…')}</option>
            {[...new Set([...(out ? EXPENSE_CATEGORIES : INCOME_CATEGORIES), f.category].filter(Boolean))].map((c) => <option key={c} value={c}>{tr(c)}</option>)}
          </Select>
          <Input label="What for" placeholder={out ? 'e.g. Office rent' : 'e.g. Referral bonus'} {...form.bind('title')} />
        </div>
        {isPaid && <ModePicker label={out ? 'Paid by' : 'Received by'} value={f.payment_mode} onChange={(m) => form.set('payment_mode', m)} error={form.errors.payment_mode?.[0]} />}
        {out && (record?.rolled
          ? record.repeats !== 'none' && <p className="text-sm text-slate-600">{tr('This repeats. The next bill is already in Bills to pay; change or stop the repeat there.')}</p>
          : <Segmented label="Repeats" options={[{ value: 'none', label: 'No' }, { value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }]} value={f.repeats} onChange={(v) => form.set('repeats', v)} />)}
        <details className="text-sm" open={!!(record && (record.party || record.client_id || record.notes))}>
          <summary className="py-1 font-medium text-slate-600 hover:text-slate-900">{tr('Add person, client or notes')}</summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <Input label={out ? 'Paid to' : 'Received from'} {...form.bind('party')} />
            <Select label="Related client" {...form.bind('client_id')}>
              <option value="">{tr('None')}</option>
              {clients.data?.map((c) => <option key={c.id} value={c.id}>{clientName(c)}</option>)}
            </Select>
            <Textarea className="sm:col-span-2" label="Notes" rows={2} {...form.bind('notes')} />
          </div>
        </details>
      </div>
    </Modal>
  )
}

/** Pay a bill that was entered (or repeated) earlier. */
export function PayBillModal({ bill, onClose }) {
  const toast = useToast()
  const form = useForm({ amount: bill.amount, paid_on: todayISO(), payment_mode: 'upi' })
  const [busy, run] = useSubmit(form, toast)
  return (
    <Modal onClose={onClose} size="sm" title={tr('Pay {name}', { name: bill.title })}
      onSubmit={() => run(() => api.post(`/transactions/${bill.id}/pay`, form.values), tr('{name} paid', { name: bill.title }), onClose)}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>{tr('Mark {amount} paid', { amount: money(form.values.amount) })}</Button></>}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">{bill.party && `${tr('To {name}', { name: bill.party })}. `}{tr('Due {date}', { date: fmtDate(bill.due_on) })}, {dueText(bill.due_on)}.</p>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Amount paid (₹)" type="number" step="0.01" inputMode="decimal" {...form.bind('amount')} />
          <Input label="Date paid" type="date" max={todayISO()} {...form.bind('paid_on')} />
        </div>
        <ModePicker value={form.values.payment_mode} onChange={(m) => form.set('payment_mode', m)} />
      </div>
    </Modal>
  )
}

/** One line in the udhari ledger. Without a person it asks for a name and creates them if they are new. */
export function UdhariModal({ person, entry, type = 'gave', amount = '', onClose, onSaved }) {
  const toast = useToast()
  const { open } = useActions()
  const { data } = useFetch(person ? null : '/udhari')
  const form = useForm({
    type: entry?.type || type, amount: entry?.amount || amount, entry_date: entry?.entry_date || todayISO(), payment_mode: entry?.payment_mode || 'cash',
    notes: entry?.notes || '', name: '', mobile: '', settle_on: '',
  })
  const [busy, run] = useSubmit(form, toast)
  const f = form.values
  const known = person || data?.people.find((p) => p.name.trim().toLowerCase() === f.name.trim().toLowerCase())
  const gave = f.type === 'gave'

  const save = () => run(
    () => entry ? api.put(`/udhari/entries/${entry.id}`, f) : api.post('/udhari/entries', { ...f, person_id: known?.id }),
    entry ? 'Changes saved' : tr(gave ? '{amount} given to {name}' : '{amount} received from {name}', { amount: money(f.amount), name: known?.name || f.name }),
    (res) => { onSaved?.(res); onClose() },
  )

  return (
    <Modal onClose={onClose} onSubmit={save} title={entry ? 'Edit udhari entry' : person ? tr('Udhari with {name}', { name: person.name }) : 'Add udhari'}
      footer={
        <>
          {entry && <Button variant="dangerGhost" className="mr-auto" onClick={() => open('deleteEntry', { entry, onDone: onClose })}>Delete</Button>}
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>{entry ? 'Save changes' : tr(gave ? 'You gave {amount}' : 'You got {amount}', { amount: money(f.amount) })}</Button>
        </>
      }>
      <div className="space-y-4">
        <Segmented label="What happened" value={f.type} onChange={(v) => form.set('type', v)} options={[
          { value: 'gave', label: 'You gave money', activeClass: 'border-red-700 bg-red-50 text-red-700' },
          { value: 'got', label: 'You got money' },
        ]} />
        <div className="grid gap-3 sm:grid-cols-2">
          {!person && (
            <>
              <Input label="Person *" list="udhari-people" autoComplete="off" data-autofocus placeholder="Type a name" {...form.bind('name')}
                hint={known ? balanceText(known.balance) : f.name.trim() ? 'New person' : undefined} />
              <datalist id="udhari-people">{data?.people.map((p) => <option key={p.id} value={p.name} />)}</datalist>
              {!known && <Input label="Mobile" inputMode="tel" {...form.bind('mobile')} />}
            </>
          )}
          <Input label="Amount (₹) *" type="number" step="0.01" inputMode="decimal" data-autofocus={person ? '' : undefined} {...form.bind('amount')} />
          <Input label="Date" type="date" max={todayISO()} {...form.bind('entry_date')} />
          {!known && !entry && <Input label="Promised return date" type="date" hint="Optional. Shows on Home when it is due." {...form.bind('settle_on')} />}
          <Input label="Note" {...form.bind('notes')} />
        </div>
        <ModePicker label="By" value={f.payment_mode} onChange={(m) => form.set('payment_mode', m)} />
      </div>
    </Modal>
  )
}

export const balanceText = (b) => (b === 0 ? tr('Settled') : tr(b > 0 ? 'Owes you {amount}' : 'You owe {amount}', { amount: money(Math.abs(b)) }))

export function PersonModal({ person, onClose }) {
  const toast = useToast()
  const form = useForm({ name: person.name, mobile: person.mobile || '', settle_on: person.settle_on || '', notes: person.notes || '' })
  const [busy, run] = useSubmit(form, toast)
  return (
    <Modal onClose={onClose} size="sm" title={tr('Edit {name}', { name: person.name })}
      onSubmit={() => run(() => api.put(`/udhari/people/${person.id}`, form.values), 'Changes saved', onClose)}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save changes</Button></>}>
      <div className="space-y-3">
        <Input label="Name *" {...form.bind('name')} />
        <Input label="Mobile" inputMode="tel" {...form.bind('mobile')} />
        <Input label="Promised return date" type="date" {...form.bind('settle_on')} />
        <Textarea label="Notes" rows={2} {...form.bind('notes')} />
      </div>
    </Modal>
  )
}

export function BalanceModal({ balance, onClose }) {
  const toast = useToast()
  const form = useForm({ cash: balance?.cash ?? '', bank: balance?.bank ?? '' })
  const [busy, run] = useSubmit(form, toast)
  return (
    <Modal onClose={onClose} size="sm" title="Set your balance"
      onSubmit={() => run(() => api.post('/money/balance', form.values), 'Balance updated', onClose)}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save balance</Button></>}>
      <div className="space-y-3">
        <p className="text-sm text-slate-600">{tr('Enter what you have right now. From here on, every payment, expense and udhari you record updates it.')}</p>
        <Input label="Cash in hand (₹)" type="number" step="0.01" inputMode="decimal" {...form.bind('cash')} />
        <Input label="Bank and UPI (₹)" type="number" step="0.01" inputMode="decimal" {...form.bind('bank')} />
      </div>
    </Modal>
  )
}

/** "Receive payment" from anywhere: pick which client bill the money is for. */
export function ReceivePicker({ onClose }) {
  const { open } = useActions()
  const { data, loading, error, reload } = useFetch('/dues')
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (data || []).filter((p) => !s || [clientName(p.client), p.client?.name, p.client?.mobile, p.subscription?.title].some((x) => String(x || '').toLowerCase().includes(s)))
  }, [data, q])
  const pick = (p) => { onClose(); open('receive', { payment: p }) }

  return (
    <Modal onClose={onClose} title="Who paid you?" footer={<Button variant="secondary" onClick={() => { onClose(); open('income') }}>Money not from a client bill</Button>}>
      <SearchInput className="sm:w-full" placeholder="Search client or service" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="-mx-5 mt-2 min-h-60">
        {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : rows.length === 0 ? (
          <Empty title={data.length ? 'No unpaid bill matches' : 'No unpaid client bills'} hint="To bill a client for new work, create a one-time bill first."
            action={<Button variant="secondary" onClick={() => { onClose(); open('bill') }}>Bill a client</Button>} />
        ) : (
          <RowList>
            {rows.map((p) => {
              const late = daysFromToday(p.due_date) < 0
              return <Row key={p.id} onClick={() => pick(p)} title={clientName(p.client)} detail={`${p.subscription?.title}, ${p.period_label || fmtDate(p.due_date)}`}
                amount={money(p.amount)} amountNote={<span className={late ? 'font-medium text-red-700' : ''}>{dueText(p.due_date)}</span>} />
            })}
          </RowList>
        )}
      </div>
    </Modal>
  )
}
