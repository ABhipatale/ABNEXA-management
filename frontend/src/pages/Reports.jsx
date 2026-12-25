import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download } from 'lucide-react'
import { useActions } from '../lib/actions'
import { useFetch } from '../lib/hooks'
import { addDays, downloadCSV, dueText, fmtDate, label, money, moneyCompact, toISO, todayISO } from '../lib/format'
import { t as tr, tn, withLang } from '../lib/i18n'
import { Button, Card, Empty, ErrorBox, Figures, FilterSelect, Input, PageHeader, Spinner, Table, Td, Th } from '../components/ui'

const REPORTS = {
  profit: 'Profit by month', expenses: 'Expenses by category', client: 'Income by client', service: 'Income by service', method: 'Income by payment method',
  daily: 'Income by day', weekly: 'Income by week', monthly: 'Income by month', yearly: 'Income by year', pending: 'Unpaid bills',
}
const now = new Date()
const month = (n, end) => toISO(end ? new Date(now.getFullYear(), now.getMonth() + n + 1, 0) : new Date(now.getFullYear(), now.getMonth() + n, 1))
const fy = now.getMonth() < 3 ? now.getFullYear() - 1 : now.getFullYear()
const PRESETS = [
  ['This month', month(0), todayISO()], ['Last month', month(-1), month(-1, true)], ['Last 30 days', addDays(todayISO(), -30), todayISO()],
  ['This year', `${now.getFullYear()}-01-01`, todayISO()], ['This financial year', `${fy}-04-01`, todayISO()], ['All time', '2000-01-01', todayISO()],
]

export default function Reports() {
  const { open } = useActions()
  const [type, setType] = useState('profit')
  const [range, setRange] = useState(PRESETS[3].slice(1))
  const [custom, setCustom] = useState(false)
  const { data, loading, error, reload } = useFetch(`/reports/${type}`, { from: range[0], to: range[1] })

  const ready = data?.type === type // while switching, the previous report is still loaded
  const isProfit = type === 'profit'
  const isPending = type === 'pending'
  let rows = ready ? data.rows : []
  if (isProfit) rows = rows.slice(Math.max(0, rows.findIndex((r) => r.income || r.expense)))
  const total = (k) => rows.reduce((t, r) => t + Number(r[k] || 0), 0)
  const preset = custom ? 'custom' : PRESETS.find(([, a, b]) => a === range[0] && b === range[1])?.[0] || 'custom'

  const exportCsv = () => downloadCSV(`abnexa-${type}.csv`, isPending
    ? [['Client and service', 'Due date', 'Status', 'Amount'], ...rows.map((r) => [r.label, r.due_date, withLang('en', () => label(r.status)), r.revenue])]
    : isProfit ? [['Month', 'Income', 'Expenses', 'Profit'], ...rows.map((r) => [r.label, r.income, r.expense, r.profit])]
      : [['Name', 'Entries', 'Amount'], ...rows.map((r) => [r.label, r.count ?? '', r.revenue])])

  const ranked = ['client', 'service', 'expenses'].includes(type)
  const color = type === 'expenses' ? '#94a3b8' : '#047857'
  const max = Math.max(1, ...rows.map((r) => Number(r.revenue)))

  return (
    <>
      <PageHeader title="Reports" actions={<Button variant="secondary" icon={Download} disabled={!rows.length} onClick={exportCsv}>Export CSV</Button>} />
      <div className="mb-4 grid grid-cols-2 items-end gap-2 sm:flex sm:flex-wrap">
        <FilterSelect aria-label="Report" className="max-sm:col-span-2" value={type} onChange={(e) => setType(e.target.value)}>
          {Object.entries(REPORTS).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}
        </FilterSelect>
        {!isPending && (
          <FilterSelect aria-label="Dates" className="max-sm:col-span-2" value={preset} onChange={(e) => {
            const p = PRESETS.find(([l]) => l === e.target.value)
            setCustom(!p)
            if (p) setRange(p.slice(1))
          }}>
            {PRESETS.map(([l]) => <option key={l} value={l}>{tr(l)}</option>)}
            <option value="custom">{tr('Choose dates')}</option>
          </FilterSelect>
        )}
        {!isPending && preset === 'custom' && <>
          <Input aria-label={tr('From')} type="date" value={range[0]} max={range[1]} onChange={(e) => e.target.value && setRange([e.target.value, range[1]])} />
          <Input aria-label={tr('To')} type="date" value={range[1]} min={range[0]} onChange={(e) => e.target.value && setRange([range[0], e.target.value])} />
        </>}
      </div>

      {error ? <ErrorBox error={error} onRetry={reload} /> : !ready ? <Spinner /> : (
        <div className={loading ? 'opacity-60' : ''}>
          {isProfit ? (
            <Figures items={[
              { label: 'Income', value: money(total('income')), tone: 'green' }, { label: 'Expenses', value: money(total('expense')) },
              { label: total('profit') < 0 ? 'Loss' : 'Profit', value: money(Math.abs(total('profit'))), tone: total('profit') < 0 ? 'red' : undefined },
            ]} />
          ) : isPending || type === 'expenses' ? <Figures items={[{ label: isPending ? 'Total unpaid' : 'Total spent', value: money(data.total) }, { label: isPending ? 'Bills' : 'Categories', value: rows.length }]} /> : (
            <Figures items={[{ label: 'Received from clients', value: money(data.total), tone: 'green' }, { label: 'Online', value: money(data.methods.online) }, { label: 'Offline', value: money(data.methods.offline) }]} />
          )}

          <Card className="mt-4 overflow-hidden">
            {rows.length === 0 ? <Empty title="Nothing recorded in these dates" /> : (
              <>
                {!isPending && !ranked && rows.length > 1 && (
                  <div className="h-64 border-b border-slate-200 px-2 pb-2 pt-5 sm:px-3">
                    <ResponsiveContainer>
                      <BarChart data={rows} barGap={2} accessibilityLayer>
                        <CartesianGrid vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                        <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={moneyCompact} width={52} />
                        <Tooltip formatter={(v) => money(v)} cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }} />
                        {isProfit && <Legend itemSorter={null} iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span className="text-slate-600">{v}</span>} />}
                        <Bar dataKey={isProfit ? 'income' : 'revenue'} name={tr('Income')} fill={color} radius={[3, 3, 0, 0]} maxBarSize={32} isAnimationActive={false} />
                        {isProfit && <Bar dataKey="expense" name={tr('Expenses')} fill="#94a3b8" radius={[3, 3, 0, 0]} maxBarSize={32} isAnimationActive={false} />}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
                {ranked ? (
                  <ul className="divide-y divide-slate-100">
                    {rows.map((r) => {
                      const body = <>
                        <span className="flex items-baseline justify-between gap-3 text-sm"><span className="min-w-0 truncate font-medium text-slate-900">{type === 'expenses' ? tr(r.label) : r.label}</span><span className="shrink-0 font-semibold tabular-nums">{money(r.revenue)}</span></span>
                        <span className="mt-2 block h-1.5 bg-slate-100"><span className="block h-full" style={{ width: `${(r.revenue / max) * 100}%`, background: color }} /></span>
                        <span className="mt-1.5 block text-xs text-slate-500">{tn(r.count, '{n} entry, {share}% of total', '{n} entries, {share}% of total', { share: data.total ? Math.round((r.revenue / data.total) * 100) : 0 })}</span>
                      </>
                      return <li key={r.key}>{type === 'client'
                        ? <button type="button" onClick={() => open('clientPanel', { id: Number(r.key) })} className="block w-full px-4 py-3 text-left hover:bg-slate-50 active:bg-slate-100 sm:px-5">{body}</button>
                        : <div className="px-4 py-3 sm:px-5">{body}</div>}</li>
                    })}
                  </ul>
                ) : (
                  <Table>
                    <thead className="border-b border-slate-200 bg-slate-50">
                      <tr>{(isPending ? ['Client and service', 'Due', 'Amount'] : isProfit ? ['Month', 'Income', 'Expenses', 'Profit'] : ['Name', 'Payments', 'Amount']).map((h, i) => <Th key={h} className={i && !(isPending && i === 1) ? 'text-right' : ''}>{h}</Th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(isProfit ? [...rows].reverse() : rows).map((r) => (
                        <tr key={r.key}>
                          <Td className="font-medium">{r.label}</Td>
                          {isPending && <Td>{fmtDate(r.due_date)} <span className={r.status === 'overdue' ? 'font-medium text-red-700' : 'text-slate-500'}>({dueText(r.due_date)})</span></Td>}
                          {isProfit && <><Td className="text-right tabular-nums">{money(r.income)}</Td><Td className="text-right tabular-nums">{money(r.expense)}</Td></>}
                          {!isPending && !isProfit && <Td className="text-right tabular-nums text-slate-600">{r.count ?? ''}</Td>}
                          <Td className={`text-right font-semibold tabular-nums ${r.revenue < 0 ? 'text-red-700' : ''}`}>{money(r.revenue)}</Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </>
            )}
          </Card>
        </div>
      )}
    </>
  )
}
