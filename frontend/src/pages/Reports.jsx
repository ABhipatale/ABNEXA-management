import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download } from 'lucide-react'
import { useFetch } from '../lib/hooks'
import { addDays, downloadCSV, fmtDate, money, moneyCompact, toISO, todayISO } from '../lib/format'
import { Button, Card, CardHeader, Empty, ErrorBox, Input, PageHeader, Spinner, StatusBadge, Table, Td, Th, cx } from '../components/ui'

const REPORTS = [
  ['daily', 'Daily revenue'], ['weekly', 'Weekly revenue'], ['monthly', 'Monthly revenue'], ['yearly', 'Yearly revenue'],
  ['client', 'Client-wise'], ['service', 'Service-wise'], ['pending', 'Pending collection'], ['method', 'Online vs offline'],
]
const now = new Date()
const PRESETS = {
  'This month': [toISO(new Date(now.getFullYear(), now.getMonth(), 1)), todayISO()],
  'Last 30 days': [addDays(todayISO(), -30), todayISO()],
  'This year': [`${now.getFullYear()}-01-01`, todayISO()],
  'All time': ['2000-01-01', todayISO()],
}

export default function Reports() {
  const [type, setType] = useState('monthly')
  const [range, setRange] = useState(PRESETS['This year'])
  const { data, loading, error, reload } = useFetch(`/reports/${type}`, { from: range[0], to: range[1] })

  const exportCsv = () => {
    const rows = data.type === 'pending'
      ? [['Client / Service', 'Due date', 'Status', 'Amount'], ...data.rows.map((r) => [r.label, r.due_date, r.status, r.revenue])]
      : [['Label', 'Payments', 'Revenue'], ...data.rows.map((r) => [r.label, r.count ?? '', r.revenue])]
    downloadCSV(`abnexa-${type}-report.csv`, rows)
  }
  const chartable = data && !['pending'].includes(data.type) && data.rows.length > 0

  return (
    <>
      <PageHeader title="Reports" subtitle="All figures are calculated from confirmed payments only." actions={data && <Button variant="secondary" icon={Download} onClick={exportCsv}>Export CSV</Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        {REPORTS.map(([k, l]) => (
          <button key={k} onClick={() => setType(k)} className={cx('rounded-lg border px-3 py-1.5 text-sm font-medium transition', type === k ? 'border-navy bg-navy text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50')}>{l}</button>
        ))}
      </div>

      {type !== 'pending' && (
        <Card className="mb-4 p-4">
          <div className="flex flex-wrap items-end gap-3">
            <Input label="From" type="date" value={range[0]} onChange={(e) => setRange([e.target.value, range[1]])} />
            <Input label="To" type="date" value={range[1]} onChange={(e) => setRange([range[0], e.target.value])} />
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(PRESETS).map(([l, r]) => <Button key={l} size="sm" variant="secondary" onClick={() => setRange(r)}>{l}</Button>)}
            </div>
          </div>
        </Card>
      )}

      {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card className="p-4"><div className="text-xs text-slate-500">{type === 'pending' ? 'Total outstanding' : 'Total revenue'}</div><div className="text-2xl font-semibold tabular-nums">{money(data.total)}</div></Card>
            {type !== 'pending' && (
              <>
                <Card className="p-4"><div className="text-xs text-slate-500">Online</div><div className="text-xl font-semibold tabular-nums">{money(data.methods.online)}</div></Card>
                <Card className="p-4"><div className="text-xs text-slate-500">Offline</div><div className="text-xl font-semibold tabular-nums">{money(data.methods.offline)}</div></Card>
                <Card className="p-4"><div className="text-xs text-slate-500">Cash · UPI · Bank · Other</div><div className="text-sm font-medium tabular-nums">{[data.methods.cash, data.methods.upi, data.methods.bank_transfer, data.methods.other].map(moneyCompact).join(' · ')}</div></Card>
              </>
            )}
          </div>

          {chartable && (
            <Card className="mb-4">
              <div className="h-64 p-3">
                <ResponsiveContainer>
                  <BarChart data={data.rows}>
                    <CartesianGrid vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={moneyCompact} width={48} />
                    <Tooltip formatter={(v) => money(v)} cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title={REPORTS.find((r) => r[0] === type)[1]} subtitle={type === 'pending' ? 'Unpaid payments, oldest first' : `${fmtDate(data.from)} – ${fmtDate(data.to)}`} />
            {data.rows.length === 0 ? <Empty title="No data for this range" /> : (
              <div className="mt-3">
                <Table>
                  <thead className="border-y border-slate-100 bg-slate-50/60">
                    <tr><Th>{type === 'pending' ? 'Client / Service' : 'Name'}</Th>{type === 'pending' ? <><Th>Due</Th><Th>Status</Th></> : <Th className="text-right">Payments</Th>}<Th className="text-right">{type === 'pending' ? 'Amount' : 'Revenue'}</Th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.rows.map((r) => (
                      <tr key={r.key}>
                        <Td className="font-medium">{r.label}</Td>
                        {type === 'pending' ? <><Td>{fmtDate(r.due_date)}</Td><Td><StatusBadge status={r.status} /></Td></> : <Td className="text-right tabular-nums text-slate-500">{r.count ?? '—'}</Td>}
                        <Td className="text-right font-medium tabular-nums">{money(r.revenue)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </Card>
        </>
      )}
    </>
  )
}
