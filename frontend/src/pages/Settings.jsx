import { useEffect, useState } from 'react'
import { AlertCircle, RotateCcw } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../auth'
import { useFetch, useForm } from '../lib/hooks'
import { getLang, setLang, t as tr } from '../lib/i18n'
import { Button, Card, CardHeader, ErrorBox, Input, PageHeader, Segmented, Spinner, Textarea, Toggle, useToast } from '../components/ui'

const TOKENS = ['{owner_name}', '{client_name}', '{service}', '{amount}', '{due_date}', '{frequency}', '{status}', '{days_overdue}']
const TEMPLATE_LABELS = { monthly: 'Monthly / quarterly / custom reminder', yearly: 'Yearly renewal reminder', overdue: 'Overdue reminder' }
const parseList = (s) => String(s).split(',').map((x) => x.trim()).filter((x) => x !== '').map(Number).filter((n) => Number.isInteger(n) && n >= 0)

export default function Settings() {
  const { data, loading, error, reload } = useFetch('/settings', undefined, { live: false })
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const form = useForm({})
  const [short, setShort] = useState('3, 0')
  const [yearly, setYearly] = useState('8, 3, 0')
  const profile = useForm({ name: user.name, email: user.email, mobile: user.mobile || '', current_password: '', password: '', password_confirmation: '' })

  useEffect(() => {
    if (data) {
      form.reset(data.settings)
      setShort((data.settings.short_offsets || []).join(', '))
      setYearly((data.settings.yearly_offsets || []).join(', '))
    }
    // eslint-disable-next-line
  }, [data])

  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  const v = form.values
  const tpl = (k) => ({ value: v.templates?.[k] ?? '', onChange: (e) => form.set('templates', { ...v.templates, [k]: e.target.value }), error: form.errors[`templates.${k}`]?.[0] })

  const run = async (key, fn, ok) => {
    setBusy(key)
    try { const r = await fn(); toast(typeof ok === 'function' ? ok(r) : ok) } catch (e) { toast(e.message, 'error') } finally { setBusy('') }
  }

  const save = async () => {
    setBusy('save'); form.setErrors({})
    try {
      await api.put('/settings', { ...v, short_offsets: parseList(short), yearly_offsets: parseList(yearly) })
      toast('Notification settings saved'); reload()
    } catch (e) { form.setErrors(e.errors || {}); toast(e.message, 'error') } finally { setBusy('') }
  }

  const saveProfile = async () => {
    setBusy('profile'); profile.setErrors({})
    try {
      const body = { ...profile.values }
      if (!body.password) { delete body.password; delete body.password_confirmation; delete body.current_password }
      setUser(await api.put('/auth/profile', body))
      profile.set('password', ''); profile.set('password_confirmation', ''); profile.set('current_password', '')
      toast('Profile updated')
    } catch (e) { profile.setErrors(e.errors || {}); if (!e.errors) toast(e.message, 'error') } finally { setBusy('') }
  }

  return (
    <>
      <PageHeader title="Settings" />

      {data.sms_driver === 'log' && (
        <div className="mb-4 flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <div>{tr('SMS is in demo mode. Reminders are written to the history but not sent to your phone. To send real SMS, add your Twilio details in backend/.env (steps are in the README).')}</div>
        </div>
      )}

      <Card className="mb-4 p-5">
        <div className="max-w-xs"><Segmented label="App language" value={getLang()} onChange={(l) => l !== getLang() && setLang(l)} options={[{ value: 'en', label: 'English' }, { value: 'mr', label: 'मराठी' }]} /></div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader title="Reminders to you" subtitle="Sent to this number by SMS." />
          <div className="grid gap-x-6 gap-y-3 p-5 sm:grid-cols-2">
            <Input label="My mobile number" inputMode="tel" {...form.bind('owner_mobile')} />
            <Input label="Send at" type="time" hint="Messages go out after this time." {...form.bind('notify_time')} />
            <Input label="Repeat overdue reminder every (days)" type="number" min="1" max="30" {...form.bind('overdue_repeat_days')} />
            <div className="sm:col-span-2 divide-y divide-slate-100 rounded-lg border border-slate-200 px-4">
              <Toggle label="Payment reminders" hint="Turns all payment reminders on or off." checked={!!v.reminders_enabled} onChange={(x) => form.set('reminders_enabled', x)} />
              <Toggle label="Daily follow-up SMS" hint="Every morning: who to call today (late and due today)." checked={!!v.daily_enabled} onChange={(x) => form.set('daily_enabled', x)} />
              <Toggle label="Weekly summary" hint="Every Monday, with last week's income and what is due." checked={!!v.weekly_enabled} onChange={(x) => form.set('weekly_enabled', x)} />
              <Toggle label="Monthly summary" hint="On the 1st, with last month's income, expenses and profit." checked={!!v.monthly_enabled} onChange={(x) => form.set('monthly_enabled', x)} />
            </div>
            <Input label="Monthly-type reminders: days before due" hint="Separate with commas. 3, 0 means 3 days before and on the due date." value={short} onChange={(e) => setShort(e.target.value)} />
            <Input label="Yearly reminders: days before renewal" hint="8, 3, 0 means 8 days before, 3 days before and on the date." value={yearly} onChange={(e) => setYearly(e.target.value)} />
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Message text" subtitle="The words in &#123;brackets&#125; are filled in for each bill." />
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap gap-1.5">{TOKENS.map((t) => <code key={t} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">{t}</code>)}</div>
            {Object.entries(TEMPLATE_LABELS).map(([k, l]) => (
              <div key={k}>
                <Textarea label={l} rows={2} {...tpl(k)} />
                <button type="button" onClick={() => form.set('templates', { ...v.templates, [k]: data.default_templates[k] })} className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"><RotateCcw className="size-3" />{tr('Reset to default')}</button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button onClick={save} loading={busy === 'save'}>Save reminder settings</Button>
        <Button variant="secondary" loading={busy === 'test'} onClick={() => run('test', () => api.post('/settings/test-message'), (r) => r.status === 'failed' ? tr('Failed: {reason}', { reason: r.response }) : r.status === 'simulated' ? 'Test message logged (demo mode)' : 'Test message sent')}>Send test message</Button>
        <Button variant="secondary" loading={busy === 'daily'} onClick={() => run('daily', () => api.post('/settings/send-summary', { type: 'daily' }), 'Daily follow-ups sent')}>{"Send today's follow-ups now"}</Button>
        <Button variant="secondary" loading={busy === 'weekly'} onClick={() => run('weekly', () => api.post('/settings/send-summary', { type: 'weekly' }), 'Weekly summary sent')}>Send weekly summary now</Button>
        <Button variant="secondary" loading={busy === 'monthly'} onClick={() => run('monthly', () => api.post('/settings/send-summary', { type: 'monthly' }), 'Monthly summary sent')}>Send monthly summary now</Button>
        <Button variant="secondary" loading={busy === 'cycle'} onClick={() => run('cycle', () => api.post('/settings/run-now'), (r) => r.output)}>Run reminder check now</Button>
      </div>

      <Card className="mt-6">
        <CardHeader title="Your account" />
        <div className="grid gap-3 p-5 sm:grid-cols-2">
          <Input label="Name" {...profile.bind('name')} />
          <Input label="Email" type="email" {...profile.bind('email')} />
          <Input label="Mobile" {...profile.bind('mobile')} />
          <div />
          <Input label="Current password" type="password" autoComplete="current-password" {...profile.bind('current_password')} />
          <div />
          <Input label="New password" type="password" autoComplete="new-password" hint="Leave blank to keep the current one." {...profile.bind('password')} />
          <Input label="Confirm new password" type="password" autoComplete="new-password" {...profile.bind('password_confirmation')} />
          <div className="sm:col-span-2"><Button onClick={saveProfile} loading={busy === 'profile'}>Update account</Button></div>
        </div>
      </Card>
    </>
  )
}
