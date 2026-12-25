import { useState } from 'react'
import { Bell, CheckCircle2, MessageCircle, Pencil, Receipt, Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import { clientName, fmtDate, freqLabel, label, money, relativeDue } from '../lib/format'
import { Button, ConfirmModal, IconButton, Input, Modal, StatusBadge, Table, Td, Th, useToast } from './ui'
import { PayModal, ReceiptModal } from './forms'
import WhatsAppModal from './WhatsAppModal'
import { t } from '../lib/i18n'
import { Link } from 'react-router-dom'

/** Payments table with the full action set (confirm paid, remind, receipt, edit, delete). */
export default function PaymentTable({ payments, onChanged, showClient = true }) {
  const toast = useToast()
  const [paying, setPaying] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [wa, setWa] = useState(null)

  const remind = async (p) => {
    setBusyId(p.id)
    try {
      const log = await api.post(`/payments/${p.id}/remind`)
      toast(log.status === 'simulated' ? 'Reminder logged (SMS driver is in demo mode)' : log.status === 'sent' ? 'Reminder sent to your mobile' : `Failed: ${log.response}`, log.status === 'failed' ? 'error' : 'success')
      onChanged?.()
    } catch (e) { toast(e.message, 'error') } finally { setBusyId(null) }
  }

  return (
    <>
      <Table>
        <thead className="border-y border-slate-100 bg-slate-50/60">
          <tr>
            {showClient && <Th>{t('Client')}</Th>}
            <Th>{t('Service')}</Th>
            <Th>{t('Due')}</Th>
            <Th className="text-right">{t('Amount')}</Th>
            <Th>{t('Status')}</Th>
            <Th className="text-right">{t('Actions')}</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {payments.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50/60">
              {showClient && (
                <Td>
                  <Link to={`/clients/${p.client_id}`} className="font-medium text-slate-900 hover:text-brand-600">{clientName(p.client)}</Link>
                </Td>
              )}
              <Td>
                <div className="text-slate-800">{p.subscription?.title}</div>
                <div className="text-xs text-slate-500">{p.period_label} · {freqLabel(p.subscription?.billing_frequency)}</div>
              </Td>
              <Td className="whitespace-nowrap">
                {p.status === 'paid' ? (
                  <>
                    <div>{fmtDate(p.paid_at)}</div>
                    <div className="text-xs text-slate-500">{label(p.payment_method)} · {p.payment_mode === 'upi' ? 'UPI' : label(p.payment_mode)}</div>
                  </>
                ) : (
                  <>
                    <div>{fmtDate(p.due_date)}</div>
                    <div className={`text-xs ${p.display_status === 'overdue' ? 'font-medium text-red-600' : 'text-slate-500'}`}>{p.status === 'pending' && relativeDue(p.due_date)}</div>
                  </>
                )}
              </Td>
              <Td className="text-right font-medium tabular-nums">{money(p.amount)}</Td>
              <Td>
                <div className="flex flex-wrap gap-1">
                  <StatusBadge status={p.display_status} />
                  {p.is_partial && <StatusBadge status="part_paid" />}
                  {p.balance_of_id && p.status !== 'paid' && <StatusBadge status="balance" />}
                </div>
              </Td>
              <Td className="text-right">
                <div className="flex justify-end gap-1">
                  {p.status === 'pending' && (
                    <>
                      <Button size="sm" icon={CheckCircle2} title="Record full or partial payment" onClick={() => setPaying(p)}>{t('Receive')}</Button>
                      <IconButton icon={MessageCircle} title="Send amount details + PDF to customer on WhatsApp" onClick={() => setWa(p)} />
                      <IconButton icon={Bell} title={t('Send reminder now')} disabled={busyId === p.id} onClick={() => remind(p)} />
                      <IconButton icon={Pencil} title={t('Edit amount / due date')} onClick={() => setEditing(p)} />
                      <IconButton icon={Trash2} title={t(p.balance_of_id ? 'Waive balance' : 'Delete')} onClick={() => setDeleting(p)} />
                    </>
                  )}
                  {p.status === 'paid' && (
                    <>
                      <IconButton icon={MessageCircle} title="Send payment details + PDF to customer on WhatsApp" onClick={() => setWa(p)} />
                      <Button size="sm" variant="secondary" icon={Receipt} onClick={() => setReceipt(p.id)}>{t('Receipt')}</Button>
                    </>
                  )}
                  {p.status === 'cancelled' && <IconButton icon={Trash2} title="Delete" onClick={() => setDeleting(p)} />}
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>

      <PayModal payment={paying} onClose={() => setPaying(null)} onPaid={(paid) => { onChanged?.(); setReceipt(paid.id) }} />
      <ReceiptModal paymentId={receipt} onClose={() => setReceipt(null)} />
      <WhatsAppModal clientId={wa?.client_id} payment={wa} onClose={() => setWa(null)} />
      <EditPayment payment={editing} onClose={() => setEditing(null)} onSaved={onChanged} />
      <ConfirmModal open={!!deleting} danger title={deleting?.balance_of_id ? 'Waive this balance?' : 'Delete payment?'} confirmLabel={deleting?.balance_of_id ? 'Waive balance' : 'Delete'}
        message={deleting?.balance_of_id
          ? `The remaining ${money(deleting.amount)} will be written off and the next billing cycle will start. The part payments already received stay on record.`
          : 'This removes the payment record and its reminders. Confirmed (paid) payments can never be deleted.'}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try { await api.del(`/payments/${deleting.id}`); toast(deleting.balance_of_id ? 'Balance waived — next cycle created' : 'Payment deleted'); onChanged?.() } catch (e) { toast(e.message, 'error') }
          setDeleting(null)
        }} />
    </>
  )
}

function EditPayment({ payment, onClose, onSaved }) {
  const toast = useToast()
  const [v, setV] = useState({})
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const [seen, setSeen] = useState(null)
  if (payment && seen !== payment.id) {
    setSeen(payment.id)
    setV({ amount: payment.amount, due_date: payment.due_date, notes: payment.notes || '' })
    setErrors({})
  }
  const save = async () => {
    setBusy(true)
    try { await api.put(`/payments/${payment.id}`, v); toast('Payment updated — reminders rescheduled'); onSaved?.(); onClose() }
    catch (e) { setErrors(e.errors || {}); if (!e.errors) toast(e.message, 'error') }
    finally { setBusy(false) }
  }
  return (
    <Modal open={!!payment} onClose={onClose} size="sm" title="Edit payment"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}>
      <div className="space-y-3">
        <Input label="Amount (₹)" type="number" step="0.01" value={v.amount ?? ''} error={errors.amount?.[0]} onChange={(e) => setV({ ...v, amount: e.target.value })} />
        <Input label="Due date" type="date" value={v.due_date ?? ''} error={errors.due_date?.[0]} onChange={(e) => setV({ ...v, due_date: e.target.value })} />
        <Input label="Notes" value={v.notes ?? ''} onChange={(e) => setV({ ...v, notes: e.target.value })} />
      </div>
    </Modal>
  )
}
