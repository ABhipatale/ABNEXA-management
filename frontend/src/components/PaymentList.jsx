import { Bell, MessageCircle, Pencil, Receipt, Trash2, User } from 'lucide-react'
import { api } from '../lib/api'
import { useActions } from '../lib/actions'
import { clientName, daysFromToday, dueText, fmtDate, modeLabel, money } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { Badge, Button, ButtonSlot, IconButton, IconSlot, Menu, Row, RowList, useToast } from './ui'

/** Client bills. Click an unpaid one to receive the money, a paid one to see its receipt. */
export default function PaymentList({ payments, showClient = true }) {
  const toast = useToast()
  const { open } = useActions()

  const remind = async (p) => {
    try {
      const log = await api.post(`/payments/${p.id}/remind`)
      toast(log.status === 'failed' ? tr('Reminder failed: {reason}', { reason: log.response }) : log.status === 'simulated' ? 'Reminder logged (SMS is in demo mode)' : 'Reminder sent to your mobile', log.status === 'failed' ? 'error' : 'success')
    } catch (e) { toast(e.message, 'error') }
  }

  const anyPending = payments.some((p) => p.status === 'pending')
  const anyActions = payments.some((p) => p.status !== 'cancelled')

  return (
    <RowList>
      {payments.map((p) => {
        const pending = p.status === 'pending'
        const paid = p.status === 'paid'
        const late = pending && daysFromToday(p.due_date) < 0
        const whatsapp = () => open('whatsapp', { clientId: p.client_id, payment: p })
        const service = [p.subscription?.title, p.period_label].filter(Boolean).join(', ')
        return (
          <Row key={p.id}
            onClick={pending ? () => open('receive', { payment: p }) : paid ? () => open('receipt', { paymentId: p.id }) : undefined}
            hint={pending ? 'Receive this payment' : paid ? 'View receipt' : undefined}
            title={showClient ? clientName(p.client) : p.subscription?.title}
            detail={showClient ? service : p.period_label}
            badges={<>
              {p.is_partial && <Badge tone="blue">{tr('Part payment')}</Badge>}
              {p.balance_of_id && <Badge tone="amber">{tr('Balance')}</Badge>}
              {Number(p.waived_amount) > 0 && <Badge>{tr('{amount} waived', { amount: money(p.waived_amount) })}</Badge>}
            </>}
            amount={money(p.amount)}
            amountClass={paid ? 'text-emerald-700' : p.status === 'cancelled' ? 'text-slate-500 line-through' : undefined}
            amountNote={paid ? `${fmtDate(p.paid_at)}, ${modeLabel(p.payment_mode)}`
              : pending ? <span className={late ? 'font-medium text-red-700' : ''}>{late ? dueText(p.due_date) : `${fmtDate(p.due_date, { day: 'numeric', month: 'short' })}, ${dueText(p.due_date)}`}</span>
                : tr(p.balance_of_id ? 'Waived' : 'Skipped')}
            actions={p.status === 'cancelled' ? anyActions && <>{anyPending && <ButtonSlot />}<IconSlot className="max-sm:hidden" /><IconSlot /></> : (
              <>
                {anyPending && <ButtonSlot>{pending && <Button size="sm" variant="moneyIn" onClick={() => open('receive', { payment: p })}>Receive</Button>}</ButtonSlot>}
                <IconButton className="max-sm:hidden" icon={MessageCircle} title="Send on WhatsApp" onClick={whatsapp} />
                <Menu items={[
                  paid && { label: 'View receipt', icon: Receipt, onClick: () => open('receipt', { paymentId: p.id }) },
                  { label: 'Send on WhatsApp', icon: MessageCircle, onClick: whatsapp },
                  showClient && { label: 'Open client', icon: User, onClick: () => open('clientPanel', { id: p.client_id }) },
                  pending && { label: 'Change amount or date', icon: Pencil, onClick: () => open('editPayment', { payment: p }) },
                  pending && { label: 'Send reminder to me', icon: Bell, onClick: () => remind(p) },
                  pending && { label: p.balance_of_id ? 'Waive balance' : 'Skip this bill', icon: Trash2, danger: true, onClick: () => open('skipPayment', { payment: p }) },
                ]} />
              </>
            )}
          />
        )
      })}
    </RowList>
  )
}
