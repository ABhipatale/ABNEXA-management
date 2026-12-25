import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import { useFetch } from '../lib/hooks'
import { addDays, clientName, money, todayISO } from '../lib/format'
import { t } from '../lib/i18n'
import { Button, Input, Modal, Select, cx, useToast } from './ui'

export const SERVICE_TYPES = ['Website', 'Mobile App', 'Software', 'Hosting & Domain', 'AMC / Support', 'SEO & Marketing', 'Design', 'Other']
export const isHostingLike = (text) => /host|domain/i.test(text || '')
const r2 = (n) => Math.round(Number(n || 0) * 100) / 100

/** Default project split: 40% advance now, 40% on delivery, 20% at go-live. */
export function defaultMilestones(total, start = todayISO()) {
  const a = r2(total * 0.4), b = r2(total * 0.4)
  return [
    { label: `${t('Advance')} (40%)`, amount: a, due_date: start },
    { label: `${t('Delivery')} (40%)`, amount: b, due_date: addDays(start, 30) },
    { label: `${t('Go-live')} (20%)`, amount: r2(total - a - b), due_date: addDays(start, 45) },
  ]
}

/** Editable instalment rows (name, amount, due date) with a running check against the total. */
export function MilestoneEditor({ rows, onChange, total, errors = {} }) {
  const set = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)))
  const sum = r2(rows.reduce((s, r) => s + Number(r.amount || 0), 0))
  const off = total != null && Math.abs(sum - Number(total || 0)) > 0.5
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <div className="mb-2 text-xs font-medium text-slate-600">{t('Instalments')}</div>
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[1fr_110px_140px_auto] items-start gap-2">
            <Input placeholder={t('Instalment name')} value={r.label} error={errors[`milestones.${i}.label`]?.[0]} onChange={(e) => set(i, 'label', e.target.value)} />
            <Input type="number" min="0" step="0.01" inputMode="decimal" value={r.amount} error={errors[`milestones.${i}.amount`]?.[0]} onChange={(e) => set(i, 'amount', e.target.value)} />
            <Input type="date" value={r.due_date} error={errors[`milestones.${i}.due_date`]?.[0]} onChange={(e) => set(i, 'due_date', e.target.value)} />
            <button type="button" title={t('Delete')} disabled={rows.length <= 1} onClick={() => onChange(rows.filter((_, j) => j !== i))}
              className="mt-2 text-slate-400 hover:text-red-600 disabled:opacity-30"><Trash2 className="size-4" /></button>
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <Button size="sm" variant="ghost" icon={Plus} onClick={() => onChange([...rows, { label: '', amount: '', due_date: addDays(rows.at(-1)?.due_date || todayISO(), 30) }])}>{t('Add instalment')}</Button>
        <span className={cx('text-xs', off ? 'font-medium text-amber-700' : 'text-slate-500')}>
          {t('Instalments add up to {sum} of {total}', { sum: money(sum), total: money(total) })}
        </span>
      </div>
    </div>
  )
}

/** Domain / provider / your cost, with the profit on this plan. */
export function HostingFields({ values, set, amount }) {
  const cost = Number(values.cost_price || 0)
  return (
    <div className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-3">
      <div className="text-xs font-medium text-slate-600 sm:col-span-3">{t('Hosting / domain details')}</div>
      <Input label={t('Domain name')} placeholder="example.in" value={values.domain || ''} onChange={(e) => set('domain', e.target.value)} />
      <Input label={t('Provider (e.g. Hostinger)')} value={values.provider || ''} onChange={(e) => set('provider', e.target.value)} />
      <Input label={t('Your cost (₹)')} type="number" min="0" step="0.01" value={values.cost_price ?? ''} onChange={(e) => set('cost_price', e.target.value)}
        hint={values.cost_price !== '' && values.cost_price != null ? `${t('Profit')}: ${money(Number(amount || 0) - cost)}` : undefined} />
    </div>
  )
}

const BILLING = [
  ['monthly', 'Monthly'], ['quarterly', 'Quarterly'], ['yearly', 'Yearly'], ['one_time', 'One-time project'], ['custom', 'Custom Billing'],
]

/**
 * "New work": client (pick or add), service (pick or add), price and billing, instalments for
 * projects and hosting details for renewals: all in one form, saved with one call.
 */
export default function NewWorkModal({ open, defaultClientId, onClose, onSaved }) {
  const toast = useToast()
  const clients = useFetch(open ? '/clients' : null)
  const services = useFetch(open ? '/services' : null)
  const blank = {
    client_mode: 'existing', client_id: defaultClientId || '', nc_name: '', nc_business: '', nc_mobile: '', nc_whatsapp: '',
    service_mode: 'existing', service_id: '', ns_name: '', ns_category: '', title: '', amount: '', billing_frequency: 'monthly',
    custom_interval_days: '', start_date: todayISO(), next_due_date: todayISO(), split: true, milestones: [],
    domain: '', provider: '', cost_price: '',
  }
  const [v, setV] = useState(blank)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (k, val) => setV((x) => ({ ...x, [k]: val }))

  useEffect(() => {
    if (open) { setV({ ...blank, client_mode: !defaultClientId && clients.data?.length === 0 ? 'new' : 'existing' }); setErrors({}) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultClientId])

  const service = services.data?.find((s) => String(s.id) === String(v.service_id))
  const serviceText = v.service_mode === 'new' ? `${v.ns_name} ${v.ns_category}` : `${service?.name || ''} ${service?.category || ''}`
  const hosting = isHostingLike(serviceText) || v.billing_frequency === 'yearly'
  const project = v.billing_frequency === 'one_time'

  const pickService = (id) => {
    const s = services.data?.find((x) => String(x.id) === String(id))
    setV((x) => ({
      ...x, service_id: id,
      title: x.title || s?.name || '',
      amount: x.amount || (s && Number(s.default_amount) ? s.default_amount : ''),
      billing_frequency: s?.default_frequency || x.billing_frequency,
    }))
  }

  // Keep the default 40/40/20 split in step with the total until the rows are edited by hand.
  const [touched, setTouched] = useState(false)
  useEffect(() => {
    if (open && project && v.split && !touched) set('milestones', defaultMilestones(Number(v.amount || 0), v.start_date))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, project, v.split, v.amount, v.start_date, touched])
  useEffect(() => { if (open) setTouched(false) }, [open])

  const err = (k) => errors[k]?.[0]

  const save = async () => {
    setBusy(true); setErrors({})
    const body = {
      title: v.title || (v.service_mode === 'new' ? v.ns_name : service?.name) || '',
      amount: v.amount, billing_frequency: v.billing_frequency,
      custom_interval_days: v.billing_frequency === 'custom' ? v.custom_interval_days : null,
      start_date: v.start_date, next_due_date: v.next_due_date || null, status: 'active', payment_method_pref: 'offline',
      milestones: project && v.split ? v.milestones : null,
      domain: hosting ? v.domain || null : null, provider: hosting ? v.provider || null : null,
      cost_price: hosting && v.cost_price !== '' ? v.cost_price : null,
      ...(v.client_mode === 'existing' ? { client_id: v.client_id || null } : { new_client: { name: v.nc_name, business_name: v.nc_business || null, mobile: v.nc_mobile, whatsapp: v.nc_whatsapp || null } }),
      ...(v.service_mode === 'existing' ? { service_id: v.service_id || null } : { new_service: { name: v.ns_name, category: v.ns_category || null } }),
    }
    try {
      const res = await api.post('/work', body)
      toast(t('Work added — payments are set up'))
      onSaved?.(res); onClose()
    } catch (e) {
      setErrors(e.errors || {})
      if (!e.errors) toast(e.message, 'error')
    } finally { setBusy(false) }
  }

  const Seg = ({ value, options, onPick }) => (
    <div className="flex flex-wrap gap-1.5">
      {options.map(([k, l]) => (
        <button key={k} type="button" onClick={() => onPick(k)}
          className={cx('rounded-lg border px-3 py-1.5 text-sm font-medium', value === k ? 'border-brand bg-brand-50 text-brand-600' : 'border-slate-200 text-slate-600 hover:border-slate-300')}>{l}</button>
      ))}
    </div>
  )

  const dueLabel = project ? t('First payment due *') : v.billing_frequency === 'yearly' ? t('Renewal date *') : t('First payment due *')

  return (
    <Modal open={open} onClose={onClose} size="lg" title={t('Add new work')}
      footer={<><Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button><Button onClick={save} loading={busy}>{t('Save work')}</Button></>}>
      <div className="space-y-5">
        {/* 1. Client */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">1. {t('Client')}</h3>
            <Seg value={v.client_mode} options={[['existing', t('Existing client')], ['new', t('New client')]]} onPick={(k) => set('client_mode', k)} />
          </div>
          {v.client_mode === 'existing' ? (
            <Select value={v.client_id} error={err('client_id')} onChange={(e) => set('client_id', e.target.value)}>
              <option value="">{t('Select client…')}</option>
              {clients.data?.map((c) => <option key={c.id} value={c.id}>{clientName(c)}{c.business_name ? ` (${c.name})` : ''} · {c.mobile}</option>)}
            </Select>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label={t('Client / contact name *')} value={v.nc_name} error={err('new_client.name')} onChange={(e) => set('nc_name', e.target.value)} />
              <Input label={t('Business name')} value={v.nc_business} onChange={(e) => set('nc_business', e.target.value)} />
              <Input label={t('Mobile *')} inputMode="tel" value={v.nc_mobile} error={err('new_client.mobile')} onChange={(e) => set('nc_mobile', e.target.value)} />
              <Input label={t('WhatsApp (if different)')} inputMode="tel" value={v.nc_whatsapp} error={err('new_client.whatsapp')} onChange={(e) => set('nc_whatsapp', e.target.value)} />
            </div>
          )}
          {err('new_client') && <p className="text-xs text-red-600">{err('new_client')}</p>}
        </section>

        {/* 2. Work */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">2. {t('What work?')}</h3>
            <Seg value={v.service_mode} options={[['existing', t('Existing service')], ['new', t('New service')]]} onPick={(k) => set('service_mode', k)} />
          </div>
          {v.service_mode === 'existing' ? (
            <Select value={v.service_id} error={err('service_id')} onChange={(e) => pickService(e.target.value)}>
              <option value="">{t('Select service…')}</option>
              {services.data?.filter((s) => s.is_active).map((s) => <option key={s.id} value={s.id}>{s.name}{s.category ? ` · ${s.category}` : ''}</option>)}
            </Select>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label={t('Service name *')} placeholder="e.g. Business Website" value={v.ns_name} error={err('new_service.name')}
                onChange={(e) => setV((x) => ({ ...x, ns_name: e.target.value, title: x.title === x.ns_name ? e.target.value : x.title }))} />
              <Select label={t('Service type')} value={v.ns_category} onChange={(e) => set('ns_category', e.target.value)}>
                <option value="">—</option>
                {SERVICE_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
          )}
          <Input label={t('Title shown to client *')} placeholder="e.g. Patil Dairy website" value={v.title} error={err('title')} onChange={(e) => set('title', e.target.value)} />
        </section>

        {/* 3. Billing */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">3. {t('How will they pay?')}</h3>
          <Seg value={v.billing_frequency} options={BILLING.map(([k, l]) => [k, t(l)])} onPick={(k) => set('billing_frequency', k)} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label={project ? t('Project total (₹) *') : t('Amount (₹) *')} type="number" min="0" step="0.01" inputMode="decimal"
              value={v.amount} error={err('amount')} onChange={(e) => set('amount', e.target.value)} />
            {v.billing_frequency === 'custom' && (
              <Input label={t('Repeat every (days) *')} type="number" min="1" value={v.custom_interval_days} error={err('custom_interval_days')} onChange={(e) => set('custom_interval_days', e.target.value)} />
            )}
            <Input label={t('Start date')} type="date" value={v.start_date} error={err('start_date')}
              onChange={(e) => setV((x) => ({ ...x, start_date: e.target.value, next_due_date: x.next_due_date === x.start_date ? e.target.value : x.next_due_date }))} />
            {!(project && v.split) && (
              <Input label={dueLabel} type="date" value={v.next_due_date} error={err('next_due_date')} onChange={(e) => set('next_due_date', e.target.value)} />
            )}
          </div>
          {project && (
            <>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={v.split} onChange={(e) => set('split', e.target.checked)} />
                {t('Split into instalments')}
              </label>
              {v.split && (
                <MilestoneEditor rows={v.milestones} total={v.amount} errors={errors}
                  onChange={(rows) => { setTouched(true); set('milestones', rows) }} />
              )}
            </>
          )}
          {hosting && <HostingFields values={v} set={set} amount={v.amount} />}
        </section>
      </div>
    </Modal>
  )
}
