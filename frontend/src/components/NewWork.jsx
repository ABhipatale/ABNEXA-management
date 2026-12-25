import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import { useActions } from '../lib/actions'
import { useFetch, useForm, useSubmit } from '../lib/hooks'
import { FREQUENCIES, addDays, clientName, fmtDate, money, parseDate, toISO, todayISO } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { Button, IconButton, Input, Modal, Segmented, Select, Textarea, cx, useToast } from './ui'

export const SERVICE_TYPES = ['Website', 'Mobile App', 'Software', 'Hosting & Domain', 'AMC / Support', 'SEO & Marketing', 'Design', 'Other']
export const isHostingLike = (text) => /host|domain/i.test(text || '')
const r2 = (n) => Math.round(Number(n || 0) * 100) / 100

/** Usual project split: 40% now, 40% on delivery, 20% at go-live. The names are saved, so they stay in English. */
function defaultMilestones(total, start) {
  const a = r2(total * 0.4)
  return [
    { label: 'Advance (40%)', amount: a || '', due_date: start },
    { label: 'Delivery (40%)', amount: a || '', due_date: addDays(start, 30) },
    { label: 'Go-live (20%)', amount: r2(total - a - a) || '', due_date: addDays(start, 45) },
  ]
}

/** One payment, or a list of instalments (name, amount, date) checked against the project total. */
export function PaymentPlan({ rows, onChange, total, start, errors = {} }) {
  const set = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)))
  const sum = r2((rows || []).reduce((s, r) => s + Number(r.amount || 0), 0))
  const off = Math.abs(sum - Number(total || 0)) > 0.005
  return (
    <div className="space-y-3">
      <Segmented label="Payment" value={!!rows} onChange={(split) => onChange(split ? defaultMilestones(Number(total || 0), start || todayISO()) : null)}
        options={[{ value: false, label: 'All at once' }, { value: true, label: 'In instalments' }]} />
      {rows && (
        <div className="rounded-lg border border-slate-200 p-3">
          <ul className="space-y-3 sm:space-y-2">
            {rows.map((r, i) => (
              <li key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:grid-cols-[1fr_130px_150px_auto]">
                <Input className="max-sm:col-span-3" aria-label={tr('Instalment name')} placeholder="Instalment name" value={r.label} error={errors[`milestones.${i}.label`]?.[0]} onChange={(e) => set(i, 'label', e.target.value)} />
                <Input aria-label={tr('Amount (₹)')} placeholder="Amount (₹)" type="number" step="0.01" inputMode="decimal" value={r.amount} error={errors[`milestones.${i}.amount`]?.[0]} onChange={(e) => set(i, 'amount', e.target.value)} />
                <Input aria-label={tr('Due date')} type="date" value={r.due_date} error={errors[`milestones.${i}.due_date`]?.[0]} onChange={(e) => set(i, 'due_date', e.target.value)} />
                <IconButton icon={Trash2} title="Remove instalment" disabled={rows.length < 2} onClick={() => onChange(rows.filter((_, j) => j !== i))} />
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <Button size="sm" variant="secondary" disabled={rows.length >= 12} onClick={() => onChange([...rows, { label: '', amount: off && sum < total ? r2(total - sum) : '', due_date: addDays(rows.at(-1).due_date || todayISO(), 30) }])}>Add instalment</Button>
            <span className={cx('text-[13px] tabular-nums', off ? 'font-medium text-red-700' : 'text-slate-600')}>{tr('{sum} of {total}', { sum: money(sum), total: money(total) })}</span>
          </div>
        </div>
      )}
    </div>
  )
}
export const planMatches = (rows, total) => !rows || Math.abs(r2(rows.reduce((s, r) => s + Number(r.amount || 0), 0)) - Number(total || 0)) <= 0.005

/** Domain, provider and your own cost, with the profit on this plan. */
export function HostingFields({ form }) {
  const { cost_price: cost, amount } = form.values
  return (
    <fieldset className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-3">
      <legend className="px-1 text-xs font-medium text-slate-600">{tr('Hosting and domain')}</legend>
      <Input label="Domain name" placeholder="example.in" autoCapitalize="none" {...form.bind('domain')} />
      <Input label="Provider" placeholder="Hostinger" {...form.bind('provider')} />
      <Input label="Your cost (₹)" type="number" step="0.01" inputMode="decimal" {...form.bind('cost_price')}
        hint={cost !== '' && cost != null ? `${tr('Profit')}: ${money(Number(amount || 0) - Number(cost))}` : undefined} />
    </fieldset>
  )
}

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

const Section = ({ title, children }) => (
  <section className="space-y-3 border-t border-slate-200 pt-4 first:border-0 first:pt-0">
    <h3 className="text-sm font-semibold text-slate-900">{tr(title)}</h3>
    {children}
  </section>
)

/**
 * Everything about new work in one form: the client (pick or add), the service (pick or add), the
 * price and how it is billed. One save creates all of it, or nothing if something is wrong.
 */
export default function NewWorkModal({ defaults, onClose, onSaved }) {
  const toast = useToast()
  const { open } = useActions()
  const clients = useFetch('/clients')
  const services = useFetch('/services')
  const form = useForm({
    client_id: '', service_id: '', title: '', amount: '', billing_frequency: 'monthly', custom_interval_days: '',
    start_date: todayISO(), next_due_date: '', end_date: '', notes: '', milestones: null, domain: '', provider: '', cost_price: '', ...defaults,
    name: '', business_name: '', mobile: '', whatsapp: '', service_name: '', service_category: '',
  })
  const [newClient, setNewClient] = useState(false)
  const [newService, setNewService] = useState(false)
  const [edited, setEdited] = useState(false) // instalments changed by hand: stop recalculating them
  const [busy, run] = useSubmit(form, toast)
  const f = form.values
  const err = (k) => form.errors[k]?.[0]

  // A brand-new account has nothing to pick from.
  const noClients = clients.data?.length === 0
  const noServices = services.data?.length === 0
  useEffect(() => { if (noClients) setNewClient(true) }, [noClients])
  useEffect(() => { if (noServices) setNewService(true) }, [noServices])

  const service = services.data?.find((s) => String(s.id) === String(f.service_id))
  const oneTime = f.billing_frequency === 'one_time'
  const rows = oneTime ? f.milestones : null
  const hosting = !oneTime && (f.billing_frequency === 'yearly' || isHostingLike(newService ? `${f.service_name} ${f.service_category}` : `${service?.name} ${service?.category}`))
  const past = pastCycles(f)

  const pickService = (id) => {
    const s = services.data?.find((x) => String(x.id) === String(id))
    const before = service?.name || ''
    form.reset({
      ...f, service_id: id,
      title: !f.title || f.title === before ? s?.name || '' : f.title,
      amount: f.amount || (Number(s?.default_amount) ? s.default_amount : ''),
      billing_frequency: defaults?.billing_frequency || s?.default_frequency || f.billing_frequency,
    })
  }
  // The suggested instalments follow the total and the start date until they are changed by hand.
  const setPlan = (change) => {
    const v = { ...f, ...change }
    form.reset({ ...v, milestones: v.milestones && !edited ? defaultMilestones(Number(v.amount || 0), v.start_date || todayISO()) : v.milestones })
  }

  const save = () => {
    if (!planMatches(rows, f.amount)) return toast(tr('The instalments must add up to {total}.', { total: money(f.amount) }), 'error')
    const body = {
      title: f.title || (newService ? f.service_name : service?.name) || '', amount: f.amount, billing_frequency: f.billing_frequency,
      custom_interval_days: f.billing_frequency === 'custom' ? f.custom_interval_days : null,
      start_date: f.start_date, next_due_date: rows ? null : f.next_due_date || null, end_date: oneTime ? null : f.end_date || null, notes: f.notes || null,
      status: 'active', payment_method_pref: 'offline', milestones: rows,
      ...(hosting && { domain: f.domain || null, provider: f.provider || null, cost_price: f.cost_price === '' ? null : f.cost_price }),
      ...(newClient ? { new_client: { name: f.name, business_name: f.business_name || null, mobile: f.mobile, whatsapp: f.whatsapp || null } } : { client_id: f.client_id || null }),
      ...(newService ? { new_service: { name: f.service_name, category: f.service_category || null } } : { service_id: f.service_id || null }),
    }
    run(() => api.post('/work', body), null, (res) => {
      toast('Work added and billed', 'success', { label: 'View client', onClick: () => open('clientPanel', { id: res.client_id }) })
      onSaved?.(res)
      onClose()
    })
  }

  return (
    <Modal onClose={onClose} onSubmit={save} size="lg" title={defaults?.billing_frequency === 'one_time' ? 'Bill a client once' : 'New work'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save work</Button></>}>
      <div className="space-y-5">
        <Section title="Client">
          {!defaults?.client_id && !noClients && <Segmented value={newClient} onChange={setNewClient} options={[{ value: false, label: 'Existing client' }, { value: true, label: 'New client' }]} />}
          {newClient ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Client name *" {...form.bind('name')} error={err('new_client.name') || err('new_client')} />
              <Input label="Mobile number *" inputMode="tel" {...form.bind('mobile')} error={err('new_client.mobile')} />
              <Input label="Business name" {...form.bind('business_name')} error={err('new_client.business_name')} />
              <Input label="WhatsApp number" hint="Only if it is different." inputMode="tel" {...form.bind('whatsapp')} error={err('new_client.whatsapp')} />
            </div>
          ) : (
            <Select aria-label={tr('Client')} {...form.bind('client_id')}>
              <option value="">{tr('Select client…')}</option>
              {clients.data?.map((c) => <option key={c.id} value={c.id}>{`${clientName(c)}${c.business_name ? ` (${c.name})` : ''}`}</option>)}
            </Select>
          )}
        </Section>

        <Section title="Service">
          {!noServices && <Segmented value={newService} onChange={setNewService} options={[{ value: false, label: 'From price list' }, { value: true, label: 'New service' }]} />}
          {newService ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Service name *" placeholder="e.g. Business website" {...form.bind('service_name')} error={err('new_service.name')} hint="Also added to your price list." />
              <Select label="Service type" {...form.bind('service_category')} error={err('new_service.category')}>
                <option value="">{tr('Choose…')}</option>
                {SERVICE_TYPES.map((s) => <option key={s} value={s}>{tr(s)}</option>)}
              </Select>
            </div>
          ) : (
            <Select aria-label={tr('Service')} value={f.service_id} error={err('service_id')} onChange={(e) => pickService(e.target.value)}>
              <option value="">{tr('Select service…')}</option>
              {services.data?.filter((s) => s.is_active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          )}
          <Input label="Name on the bill" placeholder={(newService ? f.service_name : service?.name) || 'e.g. Patil Dairy website'} hint="The client sees this. Leave blank to use the service name." {...form.bind('title')} />
        </Section>

        <Section title="Price and billing">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label={rows ? 'Project total (₹) *' : 'Amount (₹) *'} type="number" step="0.01" inputMode="decimal" value={f.amount} error={err('amount')} onChange={(e) => setPlan({ amount: e.target.value })} />
            <Select label="Billing" {...form.bind('billing_frequency')}>
              {FREQUENCIES.map((x) => <option key={x.value} value={x.value}>{tr(x.label)}</option>)}
            </Select>
            {f.billing_frequency === 'custom' && <Input label="Repeat every (days) *" type="number" min="1" {...form.bind('custom_interval_days')} />}
            <Input label="Start date" type="date" {...form.bind('start_date')} onChange={(e) => setPlan({ start_date: e.target.value })} />
            {!rows && <Input label={oneTime ? 'Due date' : 'First payment due'} hint="Leave blank to use the start date." type="date" {...form.bind('next_due_date')} />}
          </div>
          {oneTime && <PaymentPlan rows={f.milestones} total={f.amount} start={f.start_date} errors={form.errors} onChange={(m) => { setEdited(!!m && !!f.milestones); form.set('milestones', m) }} />}
          {past?.count > 1 && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              <p>{tr('This adds {n} unpaid bills ({amount}) for the time from {date} until today. If the client already paid those, start from the next one instead.', { n: past.count, amount: money(past.count * Number(f.amount || 0)), date: fmtDate(past.first) })}</p>
              <Button className="mt-2" size="sm" variant="secondary" onClick={() => form.set('next_due_date', past.next)}>{tr('Start from {date}', { date: fmtDate(past.next) })}</Button>
            </div>
          )}
          {hosting && <HostingFields form={form} />}
          <details className="text-sm">
            <summary className="py-1 font-medium text-slate-600 hover:text-slate-900">{tr(oneTime ? 'Add notes' : 'Add end date or notes')}</summary>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {!oneTime && <Input label="End date" type="date" hint="Billing stops after this date." {...form.bind('end_date')} />}
              <Textarea className="sm:col-span-2" label="Notes" rows={2} {...form.bind('notes')} />
            </div>
          </details>
        </Section>
      </div>
    </Modal>
  )
}
