import { useEffect, useState } from 'react'
import { Package, Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '../lib/api'
import { useFetch, useForm } from '../lib/hooks'
import { FREQUENCIES, freqLabel, money } from '../lib/format'
import { Badge, Button, Card, ConfirmModal, Empty, ErrorBox, IconButton, Input, Modal, PageHeader, Select, Spinner, Textarea, Toggle, useToast } from '../components/ui'

function ServiceModal({ service, open, onClose, onSaved }) {
  const toast = useToast()
  const blank = { name: '', category: '', description: '', default_amount: '', default_frequency: 'monthly', is_active: true }
  const form = useForm(blank)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) form.reset(service ? { ...blank, ...service, description: service.description || '', category: service.category || '' } : blank) /* eslint-disable-next-line */ }, [open, service])
  const save = async () => {
    setBusy(true)
    try {
      service ? await api.put(`/services/${service.id}`, form.values) : await api.post('/services', form.values)
      toast('Service saved'); onSaved(); onClose()
    } catch (e) { form.setErrors(e.errors || {}); if (!e.errors) toast(e.message, 'error') } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title={service ? 'Edit service' : 'Add service'} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}>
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

export default function Services() {
  const { data, loading, error, reload } = useFetch('/services')
  const [modal, setModal] = useState(null)
  const [del, setDel] = useState(null)
  const toast = useToast()

  return (
    <>
      <PageHeader title="Products & Services" subtitle="Your catalogue. Assign these to clients under Subscriptions." actions={<Button icon={Plus} onClick={() => setModal({})}>Add service</Button>} />
      {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : data.length === 0 ? (
        <Card><Empty icon={Package} title="No services yet" /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((s) => (
            <Card key={s.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900">{s.name}</h3>
                  <div className="mt-1 flex gap-1.5">{s.category && <Badge>{s.category}</Badge>}{!s.is_active && <Badge tone="amber">Not offered</Badge>}</div>
                </div>
                <div className="flex"><IconButton icon={Pencil} title="Edit" onClick={() => setModal({ s })} /><IconButton icon={Trash2} title="Delete" onClick={() => setDel(s)} /></div>
              </div>
              <p className="mt-3 line-clamp-2 flex-1 text-sm text-slate-500">{s.description || 'No description'}</p>
              <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-3">
                <div><div className="text-lg font-semibold tabular-nums">{money(s.default_amount)}</div><div className="text-xs text-slate-500">{freqLabel(s.default_frequency)}</div></div>
                <div className="text-right text-xs text-slate-500"><span className="font-semibold text-slate-800">{s.active_count}</span> active · {s.subscriptions_count} total</div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <ServiceModal open={!!modal} service={modal?.s} onClose={() => setModal(null)} onSaved={reload} />
      <ConfirmModal open={!!del} danger title="Delete service?" confirmLabel="Delete" message={`Delete “${del?.name}” from the catalogue? Services already assigned to clients can't be deleted.`} onClose={() => setDel(null)}
        onConfirm={async () => { try { await api.del(`/services/${del.id}`); toast('Service deleted'); reload() } catch (e) { toast(e.message, 'error') } setDel(null) }} />
    </>
  )
}
