import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { ActionsCtx } from '../lib/actions'
import { t as tr } from '../lib/i18n'
import { clientName, money } from '../lib/format'
import { ActivityModal, ClientModal, EditPaymentModal, PayModal, ReceiptModal, ServiceModal, SubscriptionModal } from './forms'
import { BalanceModal, PayBillModal, PersonModal, ReceivePicker, TransactionModal, UdhariModal } from './MoneyForms'
import { BillsPanel, ClientPanel, DuesPanel, PersonPanel, UdhariPanel } from './panels'
import NewWorkModal from './NewWork'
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
      done={p.balance_of_id ? tr('{amount} waived', { amount: money(p.amount) }) : 'Bill skipped'}
      message={p.balance_of_id
        ? tr('{name} will no longer owe the remaining {amount}. Part payments already received stay on record.', { name: clientName(p.client), amount: money(p.amount) })
        : tr('{name} will not owe {amount} for {period}. Later bills are not affected.', { name: clientName(p.client), amount: money(p.amount), period: p.period_label || tr('this bill') })} />
  ),

  expense: (p) => <TransactionModal type="out" {...p} />,
  income: (p) => <TransactionModal type="in" {...p} />,
  transaction: TransactionModal,
  payBill: PayBillModal,
  deleteTransaction: ({ record: r, ...p }) => (
    <Delete {...p} path={`/transactions/${r.id}`} title={tr('Delete {name}?', { name: r.title })} done={tr('{name} deleted', { name: r.title })}
      message={tr(r.repeats !== 'none' && !r.rolled ? 'This removes {amount} from your records. It will also stop repeating.' : 'This removes {amount} from your records.', { amount: money(r.amount) })} />
  ),
  balance: BalanceModal,

  udhari: UdhariModal,
  editPerson: PersonModal,
  deleteEntry: ({ entry: e, ...p }) => <Delete {...p} path={`/udhari/entries/${e.id}`} title="Delete this entry?" done="Entry deleted" message={tr('This removes the {amount} entry and changes the balance.', { amount: money(e.amount) })} />,
  deletePerson: ({ person: x, ...p }) => <Delete {...p} path={`/udhari/people/${x.id}`} title={tr('Delete {name}?', { name: x.name })} done={tr('{name} deleted', { name: x.name })} message={tr("This deletes {name} and every udhari entry with them. It can't be undone.", { name: x.name })} />,

  client: ClientModal,
  deleteClient: ({ client: c, ...p }) => (
    <Delete {...p} path={`/clients/${c.id}`} title={tr('Delete {name}?', { name: clientName(c) })} done="Client deleted"
      message="Their services, unpaid bills and work history are deleted too. Clients who have paid you can't be deleted; mark them inactive instead." />
  ),
  newWork: NewWorkModal,
  bill: ({ clientId, ...p }) => <NewWorkModal defaults={{ billing_frequency: 'one_time', ...(clientId && { client_id: clientId }) }} {...p} />,
  subscription: SubscriptionModal,
  deleteSubscription: ({ subscription: s, ...p }) => (
    <Delete {...p} path={`/subscriptions/${s.id}`} title={tr('Delete {name}?', { name: s.title })} done="Service deleted"
      message="Its unpaid bills are deleted too. If the client has already paid for it, set the status to Cancelled instead." />
  ),
  service: ServiceModal,
  deleteService: ({ service: s, ...p }) => <Delete {...p} path={`/services/${s.id}`} title={tr('Delete {name}?', { name: s.name })} done="Service deleted" message="Services already given to a client can't be deleted." />,
  work: ActivityModal,
  deleteWork: ({ activity: a, ...p }) => <Delete {...p} path={`/activities/${a.id}`} title="Delete work entry?" done="Work entry deleted" message={a.title} />,

  clientPanel: ClientPanel,
  personPanel: PersonPanel,
  duesPanel: DuesPanel,
  billsPanel: BillsPanel,
  udhariPanel: UdhariPanel,
}
// Forms that make sense as a link, e.g. /?do=expense (used by the phone app's long-press shortcuts).
const LINKABLE = ['receive', 'expense', 'income', 'udhari', 'client', 'newWork', 'bill', 'work', 'search']

let nextId = 0

export default function ActionsProvider({ children }) {
  const [layers, setLayers] = useState([])
  const open = useCallback((name, props = {}) => {
    const id = ++nextId
    setLayers((l) => [...l, { id, name, props }])
  }, [])
  /** Opens it unless it is already open (links and shortcuts can fire twice). */
  const openOnce = useCallback((name) => setLayers((l) => (l.some((x) => x.name === name) ? l : [...l, { id: ++nextId, name, props: {} }])), [])
  const close = useCallback((id) => setLayers((l) => l.filter((x) => x.id !== id)), [])

  const [params, setParams] = useSearchParams()
  const wanted = params.get('do')
  useEffect(() => {
    if (!wanted) return
    setParams((p) => { p.delete('do'); return p }, { replace: true })
    if (LINKABLE.includes(wanted)) openOnce(wanted)
  }, [wanted, openOnce, setParams])

  // Ctrl/Cmd + K searches from anywhere.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openOnce('search') }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openOnce])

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
