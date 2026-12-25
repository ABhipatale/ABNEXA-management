import { useEffect, useState } from 'react'
import { Download, Paperclip, Printer } from 'lucide-react'
import { api } from '../lib/api'
import { useFetch, useForm } from '../lib/hooks'
import { FREQUENCIES, clientName, fmtDate, freqLabel, label, money, todayISO } from '../lib/format'
import { Button, Input, Modal, Select, Spinner, StatusBadge, Textarea, useToast } from './ui'
import { HostingFields, MilestoneEditor, defaultMilestones, isHostingLike } from './NewWork'
import { t } from '../lib/i18n'

/** Shared submit helper: calls the API, maps validation errors onto the form, toasts success. */
function useSubmit(form, toast) {
  const [busy, setBusy] = useState(false)
  const run = async (fn, okMsg, onDone) => {
    setBusy(true)
    form.setErrors({})
    try {
      const res = await fn()
      if (okMsg) toast(okMsg)
      onDone?.(res)
    } catch (e) {
      form.setErrors(e.errors || {})
      if (!Object.keys(e.errors || {}).length) toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }
  return [busy, run]
}

const CATEGORIES = ['Retail', 'Hospitality', 'Healthcare', 'Distribution', 'Dairy', 'Education', 'Services', 'Other']

// ---------------------------------------------------------------- Client
export function ClientModal({ open, client, onClose, onSaved }) {
  const toast = useToast()
  const blank = { name: '', business_name: '', mobile: '', whatsapp: '', email: '', address: '', category: '', registered_on: todayISO(), notes: '', is_active: true }
  const form = useForm(blank)
  const [busy, run] = useSubmit(form, toast)

  useEffect(() => {
    if (open) form.reset(client ? { ...blank, ...client } : blank)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client])

  const save = () =>
    run(
      () => (client ? api.put(`/clients/${client.id}`, form.values) : api.post('/clients', form.values)),
      client ? 'Client updated' : 'Client added',
      (res) => { onSaved?.(res); onClose() },
    )

  return (
    <Modal open={open} onClose={onClose} title={client ? 'Edit client' : 'Add client'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save client</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Client name *" {...form.bind('name')} />
        <Input label="Business name" {...form.bind('business_name')} />
        <Input label="Mobile number *" inputMode="tel" {...form.bind('mobile')} />
        <Input label="WhatsApp number" inputMode="tel" {...form.bind('whatsapp')} />
        <Input label="Email" type="email" {...form.bind('email')} />
        <Select label="Client category" {...form.bind('category')}>
          <option value="">Select…</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Input label="Registration date *" type="date" {...form.bind('registered_on')} />
        <Select label="Status" value={form.values.is_active ? '1' : '0'} onChange={(e) => form.set('is_active', e.target.value === '1')}>
          <option value="1">Active</option>
          <option value="0">Inactive</option>
        </Select>
        <Textarea className="sm:col-span-2" label="Address" rows={2} {...form.bind('address')} />
        <Textarea className="sm:col-span-2" label="Notes" rows={2} {...form.bind('notes')} />
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------- Subscription
export function SubscriptionModal({ open, subscription, defaultClientId, onClose, onSaved }) {
  const toast = useToast()
  const clients = useFetch(open ? '/clients' : null)
  const services = useFetch(open ? '/services' : null)
  const blank = {
    client_id: defaultClientId || '', service_id: '', title: '', description: '', start_date: todayISO(), end_date: '',
    amount: '', billing_frequency: 'monthly', custom_interval_days: '', next_due_date: '', status: 'active',
    payment_method_pref: 'offline', notes: '', milestones: null, domain: '', provider: '', cost_price: '',
  }
  const form = useForm(blank)
  const [busy, run] = useSubmit(form, toast)

  useEffect(() => {
    if (open) form.reset(subscription ? {
      ...blank, ...subscription, end_date: subscription.end_date || '', next_due_date: subscription.next_due_date || '', custom_interval_days: subscription.custom_interval_days || '',
      domain: subscription.domain || '', provider: subscription.provider || '', cost_price: subscription.cost_price ?? '',
    } : blank)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, subscription])

  const pickService = (id) => {
    form.set('service_id', id)
    const s = services.data?.find((x) => String(x.id) === String(id))
    if (s && !subscription) {
      form.reset({
        ...form.values, service_id: id, title: form.values.title || s.name, description: form.values.description || s.description || '',
        amount: form.values.amount || s.default_amount, billing_frequency: s.default_frequency,
      })
    }
  }

  const f = form.values
  const dueHint = {
    monthly: 'Payment due date — repeats on this day every month.',
    quarterly: 'First due date — repeats every 3 months on this day.',
    yearly: 'Renewal date — repeats every year.',
    one_time: 'Date the single payment is due.',
    custom: 'First due date — repeats after the interval below.',
  }[f.billing_frequency]

  const save = () => {
    const body = {
      ...f, end_date: f.end_date || null, next_due_date: f.next_due_date || null, custom_interval_days: f.billing_frequency === 'custom' ? f.custom_interval_days : null,
      milestones: f.billing_frequency === 'one_time' && f.milestones?.length ? f.milestones : null,
      domain: f.domain || null, provider: f.provider || null, cost_price: f.cost_price === '' ? null : f.cost_price,
    }
    run(
      () => (subscription ? api.put(`/subscriptions/${subscription.id}`, body) : api.post('/subscriptions', body)),
      subscription ? 'Subscription updated' : 'Subscription created — first payment generated',
      (res) => { onSaved?.(res); onClose() },
    )
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title={subscription ? 'Edit subscription' : 'New client subscription'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Client *" {...form.bind('client_id')}>
          <option value="">Select client…</option>
          {clients.data?.map((c) => <option key={c.id} value={c.id}>{clientName(c)} — {c.name}</option>)}
        </Select>
        <Select label="Service *" value={f.service_id} error={form.errors.service_id?.[0]} onChange={(e) => pickService(e.target.value)}>
          <option value="">Select service…</option>
          {services.data?.filter((s) => s.is_active || s.id === f.service_id).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
        <Input className="sm:col-span-2" label="Service name / title *" hint="Shown in reminders, e.g. “Kirana Billing Software”" {...form.bind('title')} />
        <Input label="Service amount (₹) *" type="number" min="0" step="0.01" inputMode="decimal" {...form.bind('amount')} />
        <Select label="Billing frequency *" {...form.bind('billing_frequency')}>
          {FREQUENCIES.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
        </Select>
        {f.billing_frequency === 'custom' && <Input label="Repeat every (days) *" type="number" min="1" {...form.bind('custom_interval_days')} />}
        {f.billing_frequency === 'one_time' && (
          <div className="sm:col-span-2 space-y-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={!!f.milestones?.length}
                onChange={(e) => form.set('milestones', e.target.checked ? defaultMilestones(Number(f.amount || 0), f.next_due_date || f.start_date || todayISO()) : null)} />
              {t('Split into instalments')}
            </label>
            {!!f.milestones?.length && <MilestoneEditor rows={f.milestones} total={f.amount} errors={form.errors} onChange={(rows) => form.set('milestones', rows)} />}
          </div>
        )}
        {(isHostingLike(`${f.title} ${services.data?.find((s) => String(s.id) === String(f.service_id))?.category || ''}`) || f.billing_frequency === 'yearly' || f.domain) && (
          <div className="sm:col-span-2"><HostingFields values={f} set={form.set} amount={f.amount} /></div>
        )}
        <Input label="Service start date *" type="date" {...form.bind('start_date')} />
        <Input label={subscription ? (f.billing_frequency === 'yearly' ? 'Next renewal date' : 'Next payment due date') : 'First payment due date'} type="date" hint={dueHint} {...form.bind('next_due_date')} />
        <Input label="Service end date" type="date" hint="Optional. Billing stops after this date." {...form.bind('end_date')} />
        <Select label="Service status" {...form.bind('status')}>
          {['active', 'paused', 'expired', 'cancelled', 'completed'].map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </Select>
        <Select label="Usual payment type" {...form.bind('payment_method_pref')}>
          <option value="offline">Offline (cash / cheque)</option>
          <option value="online">Online (UPI / bank)</option>
        </Select>
        <Textarea className="sm:col-span-2" label="Service description" rows={2} {...form.bind('description')} />
        <Textarea className="sm:col-span-2" label="Notes" rows={2} {...form.bind('notes')} />
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------- Work activity
export function ActivityModal({ open, activity, defaultClientId, onClose, onSaved }) {
  const toast = useToast()
  const clients = useFetch(open ? '/clients' : null)
  const subs = useFetch(open ? '/subscriptions' : null)
  const blank = { client_id: defaultClientId || '', subscription_id: '', title: '', description: '', activity_date: todayISO(), status: 'completed', priority: 'medium', amount: '' }
  const form = useForm(blank)
  const [file, setFile] = useState(null)
  const [removeFile, setRemoveFile] = useState(false)
  const [busy, run] = useSubmit(form, toast)

  useEffect(() => {
    if (open) {
      form.reset(activity ? { ...blank, ...activity, subscription_id: activity.subscription_id || '', amount: activity.amount || '', description: activity.description || '' } : blank)
      setFile(null)
      setRemoveFile(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activity])

  const clientSubs = subs.data?.filter((s) => String(s.client_id) === String(form.values.client_id)) || []

  const save = () => {
    const fd = new FormData()
    const v = form.values
    ;['client_id', 'subscription_id', 'title', 'description', 'activity_date', 'status', 'priority', 'amount'].forEach((k) => {
      if (v[k] !== '' && v[k] != null) fd.append(k, v[k])
    })
    if (file) fd.append('attachment', file)
    if (removeFile) fd.append('remove_attachment', '1')
    run(
      () => api.upload(activity ? `/activities/${activity.id}` : '/activities', fd),
      activity ? 'Work entry updated' : 'Work entry added',
      (res) => { onSaved?.(res); onClose() },
    )
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title={activity ? 'Edit work entry' : 'Log work'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Client *" {...form.bind('client_id')} onChange={(e) => { form.set('client_id', e.target.value); form.set('subscription_id', '') }}>
          <option value="">Select client…</option>
          {clients.data?.map((c) => <option key={c.id} value={c.id}>{clientName(c)}</option>)}
        </Select>
        <Select label="Service" {...form.bind('subscription_id')}>
          <option value="">— General —</option>
          {clientSubs.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </Select>
        <Input className="sm:col-span-2" label="Work title *" placeholder="e.g. Added Google Maps integration" {...form.bind('title')} />
        <Textarea className="sm:col-span-2" label="Work description" {...form.bind('description')} />
        <Input label="Date *" type="date" {...form.bind('activity_date')} />
        <Input label="Amount (optional, ₹)" type="number" min="0" step="0.01" {...form.bind('amount')} />
        <Select label="Work status" {...form.bind('status')}>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </Select>
        <Select label="Priority" {...form.bind('priority')}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </Select>
        <div className="sm:col-span-2">
          <span className="mb-1 block text-xs font-medium text-slate-600">Attachment (optional, max 10 MB)</span>
          <input type="file" onChange={(e) => setFile(e.target.files[0])} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-200" />
          {form.errors.attachment && <span className="text-xs text-red-600">{form.errors.attachment[0]}</span>}
          {activity?.attachment_name && !file && (
            <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
              <Paperclip className="size-3.5" /> {activity.attachment_name}
              <input type="checkbox" checked={removeFile} onChange={(e) => setRemoveFile(e.target.checked)} /> remove
            </label>
          )}
        </div>
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------- Pay
/** Explicit confirmation that money was received — payments are never marked paid automatically. */
export function PayModal({ payment, onClose, onPaid }) {
  const toast = useToast()
  const form = useForm({ paid_at: todayISO(), payment_method: 'offline', payment_mode: 'cash', amount: '', reference: '', notes: '', partial: true })
  const [busy, run] = useSubmit(form, toast)

  useEffect(() => {
    if (payment) form.reset({ paid_at: todayISO(), payment_method: 'offline', payment_mode: 'cash', amount: payment.amount, reference: '', notes: '', partial: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payment])

  const setMethod = (m) => {
    form.set('payment_method', m)
    form.set('payment_mode', m === 'online' ? 'upi' : 'cash')
  }
  const modes = form.values.payment_method === 'online' ? ['upi', 'bank_transfer', 'other'] : ['cash', 'bank_transfer', 'other']

  // Any amount can be received. Less than due -> keep the rest as a pending balance (partial) or waive it.
  const due = Number(payment?.amount || 0)
  const received = Number(form.values.amount || 0)
  const short = payment && form.values.amount !== '' && received > 0 && received < due
  const balance = Math.round((due - received) * 100) / 100
  const partial = short && form.values.partial

  const confirm = () =>
    run(() => api.post(`/payments/${payment.id}/pay`, { ...form.values, partial: !!partial }),
      partial ? `Part payment recorded — ${money(balance)} still pending` : 'Payment recorded',
      (res) => { onPaid?.(res); onClose() })

  return (
    <Modal open={!!payment} onClose={onClose} size="md" title={t('Confirm payment received')}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={confirm} loading={busy}>{t(partial ? 'Record part payment' : 'Confirm & mark as paid')}</Button></>}>
      {payment && (
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-3 text-sm">
            <div className="font-medium text-slate-900">{clientName(payment.client)}</div>
            <div className="text-slate-500">{payment.subscription?.title} · {payment.period_label} · due {fmtDate(payment.due_date)}</div>
            <div className="mt-1 text-slate-700">{t('Amount due')}: <span className="font-semibold">{money(due)}</span>{payment.balance_of_id && <span className="ml-2 text-xs text-amber-700">{t('(balance from a part payment)')}</span>}</div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label={t('Amount received (₹)')} type="number" step="0.01" {...form.bind('amount')} />
            <Input label={t('Payment date')} type="date" max={todayISO()} {...form.bind('paid_at')} />
            <div className="sm:col-span-2">
              <span className="mb-1 block text-xs font-medium text-slate-600">{t('Payment type')}</span>
              <div className="grid grid-cols-2 gap-2">
                {['offline', 'online'].map((m) => (
                  <button key={m} type="button" onClick={() => setMethod(m)}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium ${form.values.payment_method === m ? 'border-brand bg-brand-50 text-brand-600' : 'border-slate-200 text-slate-600'}`}>
                    {label(m)}
                  </button>
                ))}
              </div>
            </div>
            <Select label={t('Mode')} {...form.bind('payment_mode')}>
              {modes.map((m) => <option key={m} value={m}>{m === 'upi' ? 'UPI' : label(m)}</option>)}
            </Select>
            <Input label={t('Reference / UTR (optional)')} {...form.bind('reference')} />
            <Textarea className="sm:col-span-2" label={t('Notes')} rows={2} {...form.bind('notes')} />
          </div>
          {short && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">
              <div className="mb-2 font-medium text-amber-900">{money(received)} of {money(due)} received — {money(balance)} left</div>
              <div className="space-y-1.5">
                {[[true, `Partial payment: keep ${money(balance)} as a pending balance (reminders continue)`], [false, `Settle in full: waive the remaining ${money(balance)}`]].map(([val, text]) => (
                  <label key={String(val)} className="flex cursor-pointer items-start gap-2 text-slate-700">
                    <input type="radio" className="mt-0.5" checked={form.values.partial === val} onChange={() => form.set('partial', val)} />
                    <span>{text}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-slate-500">
            {partial
              ? 'A receipt is generated for the amount received. The balance stays pending with the same due date; the next billing cycle starts once it is paid.'
              : 'After confirming, a receipt is generated, reminders stop, and the next due date is calculated automatically.'}
          </p>
        </div>
      )}
    </Modal>
  )
}

// ---------------------------------------------------------------- Receipt
export function ReceiptModal({ paymentId, onClose }) {
  const { data, loading } = useFetch(paymentId ? `/payments/${paymentId}/receipt` : null)
  const p = data?.payment
  return (
    <Modal open={!!paymentId} onClose={onClose} title="Payment receipt"
      footer={<><Button variant="secondary" onClick={onClose}>Close</Button><Button icon={Printer} onClick={() => window.print()}>Print / Save PDF</Button></>}>
      {loading || !p ? <Spinner /> : (
        <div className="print-area mx-auto max-w-lg text-sm">
          <div className="flex items-start justify-between border-b border-slate-200 pb-4">
            <div>
              <div className="text-lg font-semibold">{data.issuer.name}</div>
              <div className="text-xs text-slate-500">{data.issuer.owner}</div>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-wide text-slate-500">{p.is_partial ? 'Part payment receipt' : 'Receipt'}</div>
              <div className="font-semibold">{p.receipt_no}</div>
              <div className="text-xs text-slate-500">{fmtDate(p.paid_at)}</div>
            </div>
          </div>
          <dl className="grid grid-cols-[120px_1fr] gap-x-4 gap-y-2 py-4">
            <dt className="text-slate-500">Received from</dt><dd className="font-medium">{clientName(p.client)}<div className="font-normal text-slate-500">{p.client.name} · {p.client.mobile}</div></dd>
            <dt className="text-slate-500">Service</dt><dd>{p.subscription.title}</dd>
            <dt className="text-slate-500">Period</dt><dd>{p.period_label} ({freqLabel(p.subscription.billing_frequency)})</dd>
            <dt className="text-slate-500">Due date</dt><dd>{fmtDate(p.due_date)}</dd>
            <dt className="text-slate-500">Method</dt><dd>{label(p.payment_method)} · {p.payment_mode === 'upi' ? 'UPI' : label(p.payment_mode)}</dd>
            {p.reference && (<><dt className="text-slate-500">Reference</dt><dd>{p.reference}</dd></>)}
          </dl>
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-slate-600">Amount received</span>
            <span className="text-xl font-semibold">{money(p.amount)}</span>
          </div>
          {data.cycle && (
            <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-1 px-4 text-sm">
              <dt className="text-slate-500">Paid so far for this period ({data.cycle.installments} payment{data.cycle.installments > 1 ? 's' : ''})</dt>
              <dd className="text-right tabular-nums">{money(data.cycle.paid_total)}</dd>
              <dt className="text-slate-500">Balance due</dt>
              <dd className={`text-right font-medium tabular-nums ${data.cycle.balance_due > 0 ? 'text-amber-700' : 'text-green-700'}`}>{data.cycle.balance_due > 0 ? money(data.cycle.balance_due) : 'Nil — fully paid'}</dd>
            </dl>
          )}
          <p className="mt-4 text-center text-xs text-slate-400">Thank you for your business.</p>
        </div>
      )}
    </Modal>
  )
}

// ---------------------------------------------------------------- Work timeline
export function Timeline({ items, onEdit, onDelete, showClient }) {
  return (
    <ol className="relative ml-2 space-y-5 border-l border-slate-200 pl-6">
      {items.map((a) => (
        <li key={a.id} className="relative">
          <span className={`absolute -left-[31px] top-1.5 size-3 rounded-full ring-4 ring-white ${a.status === 'completed' ? 'bg-brand' : a.status === 'in_progress' ? 'bg-sky-500' : 'bg-amber-400'}`} />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xs font-medium text-slate-500">{fmtDate(a.activity_date, { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            <StatusBadge status={a.status} />
            {a.priority === 'high' && <StatusBadge status="high" />}
            {a.amount && <span className="text-xs font-medium text-slate-700">{money(a.amount)}</span>}
          </div>
          <div className="mt-1 text-sm font-medium text-slate-900">{a.title}</div>
          {(showClient || a.subscription) && (
            <div className="text-xs text-slate-500">{[showClient && clientName(a.client), a.subscription?.title].filter(Boolean).join(' · ')}</div>
          )}
          {a.description && <p className="mt-1 text-sm text-slate-600">{a.description}</p>}
          <div className="mt-1.5 flex items-center gap-3 text-xs">
            {a.attachment_url && (
              <a href={a.attachment_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-600 hover:underline"><Download className="size-3" />{a.attachment_name}</a>
            )}
            {onEdit && <button onClick={() => onEdit(a)} className="text-slate-500 hover:text-slate-900">Edit</button>}
            {onDelete && <button onClick={() => onDelete(a)} className="text-slate-500 hover:text-red-600">Delete</button>}
          </div>
        </li>
      ))}
    </ol>
  )
}
