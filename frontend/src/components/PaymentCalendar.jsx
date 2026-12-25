import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useFetch } from '../lib/hooks'
import { useActions } from '../lib/actions'
import { fmtDate, toISO, todayISO } from '../lib/format'
import { t as tr, tn } from '../lib/i18n'
import PaymentList from './PaymentList'
import { Button, Card, CardHeader, IconButton, cx } from './ui'

/** Month grid of payment due dates. Click a day to list what is due. */
export default function PaymentCalendar() {
  const { open } = useActions()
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
        title="Client payment calendar"
        subtitle={month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
        action={<div className="flex"><IconButton icon={ChevronLeft} title="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} /><IconButton icon={ChevronRight} title="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} /></div>}
      />
      <div className="px-3 pb-4 pt-3 sm:px-5">
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d}>{tr(d)}</div>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={i} />
            const iso = dayISO(d)
            const items = byDay[iso] || []
            const overdue = items.some((p) => p.display_status === 'overdue')
            const pending = items.some((p) => p.status === 'pending')
            return (
              <button key={i} type="button" aria-pressed={selected === iso} aria-label={`${fmtDate(iso, { day: 'numeric', month: 'long' })}, ${tn(items.length, '{n} bill', '{n} bills')}`} onClick={() => setSelected(iso)}
                className={cx('relative h-11 rounded-lg text-sm tabular-nums transition', selected === iso ? 'bg-navy text-white' : 'hover:bg-slate-100 active:bg-slate-200', iso === todayISO() && selected !== iso && 'ring-1 ring-brand')}>
                {d}
                {items.length > 0 && (
                  <span className={cx('absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full', overdue ? 'bg-red-500' : pending ? 'bg-amber-400' : 'bg-brand')} />
                )}
              </button>
            )
          })}
        </div>
      </div>
      <div className="border-t border-slate-200 pt-3">
        <h3 className="px-4 text-[13px] font-medium text-slate-600 sm:px-5">{fmtDate(selected, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
        {chosen.length ? <PaymentList payments={chosen} /> : (
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-slate-600 sm:px-5">{tr('Nothing due on this day.')}<Button size="sm" variant="ghost" onClick={() => open('bill')}>Bill a client</Button></div>
        )}
      </div>
    </Card>
  )
}
