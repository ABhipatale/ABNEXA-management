import { useEffect, useState } from 'react'
import { Download, Paperclip, Printer } from 'lucide-react'
import { api } from '../lib/api'
import { useFetch, useForm, useSubmit } from '../lib/hooks'
import { FREQUENCIES, addDays, clientName, fmtDate, freqLabel, label, modeLabel, money, parseDate, toISO, todayISO } from '../lib/format'
import { useActions } from '../lib/actions'
import { Button, Input, Modal, Segmented, Select, Spinner, StatusBadge, Textarea, Toggle, useToast } from './ui'

export const CATEGORIES = ['Retail', 'Hospitality', 'Healthcare', 'Distribution', 'Dairy', 'Education', 'Services', 'Other']

// ---------------------------------------------------------------- Client
export function ClientModal({ open = true, client, onClose, onSaved }) {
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
    <Modal open={open} onClose={onClose} onSubmit={save} title={client ? 'Edit client' : 'Add client'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save client</Button></>}>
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
/** How many bills a new plan would create for dates already behind us, and the first date still ahead. */
function pastCycles({ next_due_date, start_date, billing_frequency, custom_interval_days }) {
  const first = next_due_date || start_date
  const months = { monthly: 1, quarterly: 3, yearly: 12 }[billing_frequency]
  if (!first || (!months && !(billing_frequency === 'custom' && Number(custom_interval_days) > 0))) return null
  const d0 = parseDate(first)
  const at = (i) => {
    if (!months) return addDays(first, i * Number(custom_interval_days))
    const end = new Date(d0.getFullYear(), d0.getMonth() + i * months + 1, 0)
    return toISO(new Date(end.getFullYear(), end.getMonth(), Math.min(d0.getDate(), end.getDate())))
  }
  let count = 0
  while (count < 1000 && at(count) < todayISO()) count++
  return { count, first, next: at(count) }
}

export function SubscriptionModal({ open = true, subscription, defaults, onClose, onSaved }) {
  const toast = useToast()
  const clients = useFetch(open ? '/clients' : null)
  const services = useFetch(open ? '/services' : null)
  const blank = {
    client_id: '', service_id: '', title: '', description: '', start_date: todayISO(), end_date: '',
    amount: '', billing_frequency: 'monthly', custom_interval_days: '', next_due_date: '', status: 'active',
    payment_method_pref: 'offline', notes: '', ...defaults,
  }
  const form = useForm(blank)
  const [busy, run] = useSubmit(form, toast)
  const { open: open_ } = useActions()

  useEffect(() => {
    if (open) form.reset(subscription ? { ...blank, ...subscription, end_date: subscription.end_date || '', next_due_date: subscription.next_due_date || '', custom_interval_days: subscription.custom_interval_days || '' } : blank)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, subscription])

  const pickService = (id) => {
    form.set('service_id', id)
    const s = services.data?.find((x) => String(x.id) === String(id))
    if (s && !subscription) applyService(s)
  }
  const applyService = (s) => {
    if (s) {
      form.reset({
        ...form.values, service_id: s.id, title: form.values.title || s.name, description: form.values.description || s.description || '',
        amount: form.values.amount || s.default_amount, billing_frequency: defaults?.billing_frequency || s.default_frequency,
      })
    }
  }

  const f = form.values
  const oneTime = f.billing_frequency === 'one_time'
  const past = subscription ? null : pastCycles(f)
  const dueHint = {
    monthly: 'Repeats on this day every month.',
    quarterly: 'Repeats every 3 months on this day.',
    yearly: 'Repeats every year.',
    one_time: 'Date the single payment is due.',
    custom: 'Repeats after the number of days above.',
  }[f.billing_frequency]

  const save = () => {
    const body = { ...f, end_date: f.end_date || null, next_due_date: f.next_due_date || null, custom_interval_days: f.billing_frequency === 'custom' ? f.custom_interval_days : null }
    run(
      () => (subscription ? api.put(`/subscriptions/${subscription.id}`, body) : api.post('/subscriptions', body)),
      subscription ? 'Service updated' : oneTime ? 'Bill created' : 'Service added and billed',
      (res) => { onSaved?.(res); onClose() },
    )
  }

  return (
    <Modal open={open} onClose={onClose} onSubmit={save} size="lg" title={subscription ? 'Edit client service' : oneTime ? 'Bill a client once' : 'Add service for a client'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>{subscription ? 'Save changes' : oneTime ? 'Create bill' : 'Add service'}</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-end gap-2">
          <Select className="min-w-0 flex-1" label="Client *" {...form.bind('client_id')}>
            <option value="">Select client…</option>
            {clients.data?.map((c) => <option key={c.id} value={c.id}>{clientName(c)}{c.business_name ? ` (${c.name})` : ''}</option>)}
          </Select>
          {!subscription && <Button variant="secondary" onClick={() => open_('client', { onSaved: (c) => form.set('client_id', c.id) })}>New</Button>}
        </div>
        <div className="flex items-end gap-2">
          <Select className="min-w-0 flex-1" label="Service *" value={f.service_id} error={form.errors.service_id?.[0]} onChange={(e) => pickService(e.target.value)}>
            <option value="">Select service…</option>
            {services.data?.filter((s) => s.is_active || s.id === f.service_id).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          {!subscription && <Button variant="secondary" onClick={() => open_('service', { onSaved: applyService })}>New</Button>}
        </div>
        <Input className="sm:col-span-2" label="Service name / title *" hint="Shown in reminders, e.g. “Kirana Billing Software”" {...form.bind('title')} />
        <Input label="Service amount (₹) *" type="number" min="0" step="0.01" inputMode="decimal" {...form.bind('amount')} />
        <Select label="Billing frequency *" {...form.bind('billing_frequency')}>
          {FREQUENCIES.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
        </Select>
        {f.billing_frequency === 'custom' && <Input label="Repeat every (days) *" type="number" min="1" {...form.bind('custom_interval_days')} />}
        <Input label="Service start date *" type="date" {...form.bind('start_date')} />
        <Input label={subscription ? (f.billing_frequency === 'yearly' ? 'Next renewal date' : 'Next payment due date') : 'First payment due date'} type="date" hint={dueHint} {...form.bind('next_due_date')} />
        {past?.count > 1 && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 sm:col-span-2">
            <p>This adds <b>{past.count} unpaid bills</b> ({money(past.count * Number(f.amount || 0))}) for the time from {fmtDate(past.first)} until today. If the client already paid those, start from the next one instead.</p>
            <Button className="mt-2" size="sm" variant="secondary" onClick={() => form.set('next_due_date', past.next)}>Start from {fmtDate(past.next)}</Button>
          </div>
        )}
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

// ---------------------------------------------------------------- Service catalogue
export function ServiceModal({ service, open = true, onClose, onSaved }) {
  const toast = useToast()
  const blank = { name: '', category: '', description: '', default_amount: '', default_frequency: 'monthly', is_active: true }
  const form = useForm(blank)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) form.reset(service ? { ...blank, ...service, description: service.description || '', category: service.category || '' } : blank) /* eslint-disable-next-line */ }, [open, service])
  const save = async () => {
    setBusy(true)
    try {
      const saved = service ? await api.put(`/services/${service.id}`, form.values) : await api.post('/services', form.values)
      toast('Service saved'); onSaved?.(saved); onClose()
    } catch (e) { form.setErrors(e.errors || {}); if (!e.errors) toast(e.message, 'error') } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} onSubmit={save} title={service ? 'Edit service' : 'Add service to your price list'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save service</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input className="sm:col-span-2" label="Service name *" {...form.bind('name')} />
        <Input label="Service type" placeholder="Pick or type: Website, Hosting…" list="service-types" hint="Dues and reports are grouped by this." {...form.bind('category')} />
        <datalist id="service-types">
          {['Website', 'Mobile App', 'Software', 'Hosting & Domain', 'AMC / Support', 'SEO & Marketing', 'Design', 'Other'].map((t) => <option key={t} value={t} />)}
        </datalist>
        <Input label="Default amount (₹) *" type="number" min="0" {...form.bind('default_amount')} />
        <Select label="Default billing" {...form.bind('default_frequency')}>{FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</Select>
        <div className="flex items-end"><Toggle label="Offered" checked={form.values.is_active} onChange={(v) => form.set('is_active', v)} /></div>
        <Textarea className="sm:col-span-2" label="Description" {...form.bind('description')} />
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------- Work activity
export function ActivityModal({ open = true, activity, defaultClientId, onClose, onSaved }) {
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
    <Modal open={open} onClose={onClose} onSubmit={save} size="lg" title={activity ? 'Edit work entry' : 'Log work'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save work</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Client *" {...form.bind('client_id')} onChange={(e) => { form.set('client_id', e.target.value); form.set('subscription_id', '') }}>
          <option value="">Select client…</option>
          {clients.data?.map((c) => <option key={c.id} value={c.id}>{clientName(c)}</option>)}
        </Select>
        <Select label="Service" {...form.bind('subscription_id')}>
          <option value="">General</option>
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
/** How money moved. Shared by every money form. */
export const ModePicker = ({ label: text = 'Paid by', ...rest }) => (
  <Segmented label={text} options={['cash', 'upi', 'bank_transfer', 'other'].map((m) => ({ value: m, label: modeLabel(m) }))} {...rest} />
)

/** Explicit confirmation that money was received. Payments are never marked paid automatically. */
export function PayModal({ payment, onClose, onPaid }) {
  const toast = useToast()
  const { open } = useActions()
  const form = useForm({ paid_at: todayISO(), payment_method: 'offline', payment_mode: 'cash', amount: '', reference: '', notes: '', partial: true })
  const [busy, run] = useSubmit(form, toast)

  useEffect(() => {
    if (payment) form.reset({ paid_at: todayISO(), payment_method: 'offline', payment_mode: 'cash', amount: payment.amount, reference: '', notes: '', partial: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payment])

  const setMode = (m) => form.reset({ ...form.values, payment_mode: m, payment_method: m === 'upi' || m === 'bank_transfer' ? 'online' : 'offline' })

  // Any amount can be received. Less than due -> keep the rest as a pending balance (partial) or waive it.
  const due = Number(payment?.amount || 0)
  const received = Number(form.values.amount || 0)
  const short = payment && form.values.amount !== '' && received > 0 && received < due
  const balance = Math.round((due - received) * 100) / 100
  const partial = short && form.values.partial

  const confirm = () =>
    run(() => api.post(`/payments/${payment.id}/pay`, { ...form.values, partial: !!partial }),
      null,
      (res) => {
        toast(partial ? `Part payment saved. ${money(balance)} still pending.` : `${money(received)} received`, 'success', { label: 'View receipt', onClick: () => open('receipt', { paymentId: res.id }) })
        onPaid?.(res)
        onClose()
      })

  return (
    <Modal open={!!payment} onClose={onClose} onSubmit={confirm} size="md" title="Receive payment"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>{partial ? `Save part payment of ${money(received)}` : received ? `Receive ${money(received)}` : 'Receive payment'}</Button></>}>
      {payment && (
        <div className="space-y-4">
          <div className="rounded-lg bg-slate-100 p-3 text-sm">
            <div className="font-medium text-slate-900">{clientName(payment.client)}</div>
            <div className="text-slate-600">{payment.subscription?.title}, {payment.period_label || fmtDate(payment.due_date)}</div>
            <div className="mt-1 text-slate-700">Due {fmtDate(payment.due_date)}: <span className="font-semibold">{money(due)}</span>{payment.balance_of_id && <span className="ml-2 text-xs text-amber-700">(balance from a part payment)</span>}</div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Amount received (₹)" type="number" step="0.01" inputMode="decimal" {...form.bind('amount')} />
            <Input label="Date received" type="date" max={todayISO()} {...form.bind('paid_at')} />
            <div className="sm:col-span-2"><ModePicker label="Received by" value={form.values.payment_mode} onChange={setMode} error={form.errors.payment_mode?.[0]} /></div>
          </div>
          {short && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
              <div className="mb-2 font-medium text-amber-900">{money(received)} of {money(due)} received, {money(balance)} left</div>
              <div className="space-y-1.5">
                {[[true, `Keep ${money(balance)} as a pending balance`], [false, `Waive ${money(balance)} and close this bill`]].map(([val, text]) => (
                  <label key={String(val)} className="flex cursor-pointer items-start gap-2 text-slate-700">
                    <input type="radio" className="mt-0.5" checked={form.values.partial === val} onChange={() => form.set('partial', val)} />
                    <span>{text}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <details className="text-sm">
            <summary className="py-1 font-medium text-slate-600 hover:text-slate-900">Add reference or notes</summary>
            <div className="mt-2 grid gap-3">
              <Input label="Reference or UTR number" {...form.bind('reference')} />
              <Textarea label="Notes" rows={2} {...form.bind('notes')} />
            </div>
          </details>
        </div>
      )}
    </Modal>
  )
}

/** Change what an unpaid bill asks for, or when. */
export function EditPaymentModal({ payment, onClose }) {
  const toast = useToast()
  const form = useForm({ amount: payment.amount, due_date: payment.due_date, notes: payment.notes || '' })
  const [busy, run] = useSubmit(form, toast)
  return (
    <Modal onClose={onClose} size="sm" title="Change bill" onSubmit={() => run(() => api.put(`/payments/${payment.id}`, form.values), 'Bill updated', onClose)}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save changes</Button></>}>
      <div className="space-y-3">
        <Input label="Amount (₹)" type="number" step="0.01" inputMode="decimal" {...form.bind('amount')} />
        <Input label="Due date" type="date" {...form.bind('due_date')} />
        <Input label="Notes" {...form.bind('notes')} />
      </div>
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
              <div className="text-xs text-slate-500">{p.is_partial ? 'Part payment receipt' : 'Receipt'}</div>
              <div className="font-semibold">{p.receipt_no}</div>
              <div className="text-xs text-slate-500">{fmtDate(p.paid_at)}</div>
            </div>
          </div>
          <dl className="grid grid-cols-[120px_1fr] gap-x-4 gap-y-2 py-4">
            <dt className="text-slate-500">Received from</dt><dd className="font-medium">{clientName(p.client)}<div className="font-normal text-slate-500">{p.client.name}, {p.client.mobile}</div></dd>
            <dt className="text-slate-500">Service</dt><dd>{p.subscription.title}</dd>
            <dt className="text-slate-500">Period</dt><dd>{p.period_label} ({freqLabel(p.subscription.billing_frequency)})</dd>
            <dt className="text-slate-500">Due date</dt><dd>{fmtDate(p.due_date)}</dd>
            <dt className="text-slate-500">Method</dt><dd>{modeLabel(p.payment_mode)} ({p.payment_method})</dd>
            {p.reference && (<><dt className="text-slate-500">Reference</dt><dd>{p.reference}</dd></>)}
          </dl>
          <div className="flex items-center justify-between rounded-lg bg-slate-100 px-4 py-3">
            <span className="text-slate-600">Amount received</span>
            <span className="text-xl font-semibold">{money(p.amount)}</span>
          </div>
          {Number(p.waived_amount) > 0 && (
            <div className="mt-2 flex justify-between px-4 text-sm"><span className="text-slate-500">Discount given</span><span className="tabular-nums">{money(p.waived_amount)}</span></div>
          )}
          {data.cycle && (
            <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-1 px-4 text-sm">
              <dt className="text-slate-500">Paid so far for this period ({data.cycle.installments} payment{data.cycle.installments > 1 ? 's' : ''})</dt>
              <dd className="text-right tabular-nums">{money(data.cycle.paid_total)}</dd>
              <dt className="text-slate-500">Balance due</dt>
              <dd className={`text-right font-medium tabular-nums ${data.cycle.balance_due > 0 ? 'text-amber-700' : 'text-green-700'}`}>{data.cycle.balance_due > 0 ? money(data.cycle.balance_due) : 'Nil, fully paid'}</dd>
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
          <span className={`absolute -left-[31px] top-1.5 size-3 rounded-full ring-4 ring-white ${a.status === 'completed' ? 'bg-brand' : a.status === 'in_progress' ? 'bg-sky-600' : 'bg-amber-400'}`} />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xs font-medium text-slate-500">{fmtDate(a.activity_date, { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            <StatusBadge status={a.status} />
            {a.priority === 'high' && <StatusBadge status="high" />}
            {a.amount && <span className="text-xs font-medium text-slate-700">{money(a.amount)}</span>}
          </div>
          <div className="mt-1 text-sm font-medium text-slate-900">{a.title}</div>
          {(showClient || a.subscription) && (
            <div className="text-xs text-slate-500">{[showClient && clientName(a.client), a.subscription?.title].filter(Boolean).join(', ')}</div>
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
