import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { ActionsCtx } from '../lib/actions'
import { clientName, money } from '../lib/format'
import { ActivityModal, ClientModal, EditPaymentModal, PayModal, ReceiptModal, ServiceModal, SubscriptionModal } from './forms'
import { BalanceModal, PayBillModal, PersonModal, ReceivePicker, TransactionModal, UdhariModal } from './MoneyForms'
import { BillsPanel, ClientPanel, DuesPanel, PersonPanel, UdhariPanel } from './panels'
import SearchModal from './SearchModal'
import { ConfirmModal, useToast } from './ui'
import WhatsAppModal from './WhatsAppModal'

/** Asks first, then deletes and reports the result. */
function Delete({ path, title, message, done, confirmLabel = 'Delete', onDone, onClose }) {
  const toast = useToast()
  return (
    <ConfirmModal danger title={title} message={message} confirmLabel={confirmLabel} onClose={onClose}
      onConfirm={async () => {
        try { await api.del(path); toast(done); onClose(); onDone?.() } catch (e) { toast(e.message, 'error'); onClose() }
      }} />
  )
}

// Every form and panel that can be opened on top of a page. Each gets its props plus onClose.
const LAYERS = {
  search: SearchModal,

  receive: ({ payment, ...p }) => (payment ? <PayModal payment={payment} {...p} /> : <ReceivePicker {...p} />),
  receipt: ReceiptModal,
  whatsapp: WhatsAppModal,
  editPayment: EditPaymentModal,
  skipPayment: ({ payment: p, onClose }) => (
    <Delete path={`/payments/${p.id}`} onClose={onClose}
      title={p.balance_of_id ? 'Waive this balance?' : 'Skip this bill?'} confirmLabel={p.balance_of_id ? 'Waive balance' : 'Skip bill'}
      done={p.balance_of_id ? `${money(p.amount)} waived` : 'Bill skipped'}
      message={p.balance_of_id
        ? `${clientName(p.client)} will no longer owe the remaining ${money(p.amount)}. Part payments already received stay on record.`
        : `${clientName(p.client)} will not owe ${money(p.amount)} for ${p.period_label || 'this bill'}. Later bills are not affected.`} />
  ),

  expense: (p) => <TransactionModal type="out" {...p} />,
  income: (p) => <TransactionModal type="in" {...p} />,
  transaction: TransactionModal,
  payBill: PayBillModal,
  deleteTransaction: ({ record: r, ...p }) => (
    <Delete {...p} path={`/transactions/${r.id}`} title={`Delete ${r.title}?`} done={`${r.title} deleted`}
      message={`This removes ${money(r.amount)} from your records.${r.repeats !== 'none' && !r.rolled ? ' It will also stop repeating.' : ''}`} />
  ),
  balance: BalanceModal,

  udhari: UdhariModal,
  editPerson: PersonModal,
  deleteEntry: ({ entry: e, ...p }) => <Delete {...p} path={`/udhari/entries/${e.id}`} title="Delete this entry?" done="Entry deleted" message={`This removes the ${money(e.amount)} entry and changes the balance.`} />,
  deletePerson: ({ person: x, ...p }) => <Delete {...p} path={`/udhari/people/${x.id}`} title={`Delete ${x.name}?`} done={`${x.name} deleted`} message={`This deletes ${x.name} and every udhari entry with them. It can't be undone.`} />,

  client: ClientModal,
  deleteClient: ({ client: c, ...p }) => (
    <Delete {...p} path={`/clients/${c.id}`} title={`Delete ${clientName(c)}?`} done="Client deleted"
      message="Their services, unpaid bills and work history are deleted too. Clients who have paid you can't be deleted; mark them inactive instead." />
  ),
  subscription: SubscriptionModal,
  bill: (p) => <SubscriptionModal defaults={{ billing_frequency: 'one_time', ...(p.clientId && { client_id: p.clientId }) }} {...p} />,
  deleteSubscription: ({ subscription: s, ...p }) => (
    <Delete {...p} path={`/subscriptions/${s.id}`} title={`Delete ${s.title}?`} done="Service deleted"
      message="Its unpaid bills are deleted too. If the client has already paid for it, set the status to Cancelled instead." />
  ),
  service: ServiceModal,
  deleteService: ({ service: s, ...p }) => <Delete {...p} path={`/services/${s.id}`} title={`Delete ${s.name}?`} done="Service deleted" message="Services already given to a client can't be deleted." />,
  work: ActivityModal,
  deleteWork: ({ activity: a, ...p }) => <Delete {...p} path={`/activities/${a.id}`} title="Delete work entry?" done="Work entry deleted" message={a.title} />,

  clientPanel: ClientPanel,
  personPanel: PersonPanel,
  duesPanel: DuesPanel,
  billsPanel: BillsPanel,
  udhariPanel: UdhariPanel,
}
// Forms that make sense as a link, e.g. /?do=expense (used by the phone app's long-press shortcuts).
const LINKABLE = ['receive', 'expense', 'income', 'udhari', 'client', 'bill', 'work', 'search']

let nextId = 0

export default function ActionsProvider({ children }) {
  const [layers, setLayers] = useState([])
  const open = useCallback((name, props = {}) => {
    const id = ++nextId
    setLayers((l) => [...l, { id, name, props }])
  }, [])
  const close = useCallback((id) => setLayers((l) => l.filter((x) => x.id !== id)), [])

  const [params, setParams] = useSearchParams()
  const wanted = params.get('do')
  useEffect(() => {
    if (!wanted) return
    setParams((p) => { p.delete('do'); return p }, { replace: true })
    if (LINKABLE.includes(wanted)) open(wanted)
  }, [wanted, open, setParams])

  // Ctrl/Cmd + K searches from anywhere.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setLayers((l) => (l.some((x) => x.name === 'search') ? l : [...l, { id: ++nextId, name: 'search', props: {} }])) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const value = useMemo(() => ({ open }), [open])
  return (
    <ActionsCtx.Provider value={value}>
      {children}
      {layers.map(({ id, name, props }) => <Layer key={id} id={id} name={name} props={props} close={close} />)}
    </ActionsCtx.Provider>
  )
}

function Layer({ id, name, props, close }) {
  const Component = LAYERS[name]
  const onClose = useCallback(() => close(id), [close, id])
  return <Component {...props} onClose={onClose} />
}
