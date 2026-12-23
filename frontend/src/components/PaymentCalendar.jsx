import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useFetch } from '../lib/hooks'
import { clientName, fmtDate, money, toISO, todayISO } from '../lib/format'
import { Card, CardHeader, IconButton, StatusBadge, cx } from './ui'

/** Month grid of payment due dates. Click a day to list what is due. */
export default function PaymentCalendar() {
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [selected, setSelected] = useState(todayISO())
  const first = toISO(month)
  const last = toISO(new Date(month.getFullYear(), month.getMonth() + 1, 0))
  const { data } = useFetch('/payments', { from: first, to: last, per_page: 500 })

  const byDay = useMemo(() => {
    const m = {}
    ;(data?.data || []).filter((p) => p.status !== 'cancelled').forEach((p) => { (m[p.due_date] ||= []).push(p) })
    return m
  }, [data])

  const lead = (month.getDay() + 6) % 7 // Monday-first
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  const dayISO = (d) => toISO(new Date(month.getFullYear(), month.getMonth(), d))
  const chosen = byDay[selected] || []

  return (
    <Card>
      <CardHeader
        title="Payment calendar"
        subtitle={month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
        action={<div className="flex"><IconButton icon={ChevronLeft} title="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} /><IconButton icon={ChevronRight} title="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} /></div>}
      />
      <div className="p-5 pt-3">
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase text-slate-400">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d}>{d}</div>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={i} />
            const iso = dayISO(d)
            const items = byDay[iso] || []
            const overdue = items.some((p) => p.display_status === 'overdue')
            const pending = items.some((p) => p.status === 'pending')
            return (
              <button key={i} onClick={() => setSelected(iso)}
                className={cx('relative aspect-square rounded-lg text-sm transition', selected === iso ? 'bg-navy text-white' : 'hover:bg-slate-100', iso === todayISO() && selected !== iso && 'ring-1 ring-brand')}>
                {d}
                {items.length > 0 && (
                  <span className={cx('absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full', overdue ? 'bg-red-500' : pending ? 'bg-amber-400' : 'bg-brand')} />
                )}
              </button>
            )
          })}
        </div>
        <div className="mt-4 border-t border-slate-100 pt-3">
          <div className="mb-2 text-xs font-medium text-slate-500">{fmtDate(selected, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          {chosen.length === 0 ? <p className="text-sm text-slate-400">Nothing due.</p> : (
            <ul className="space-y-2">
              {chosen.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate"><span className="font-medium">{clientName(p.client)}</span> <span className="text-slate-500">· {p.subscription?.title}</span></span>
                  <span className="flex shrink-0 items-center gap-2"><span className="tabular-nums">{money(p.amount)}</span><StatusBadge status={p.display_status} /></span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  )
}
