import { useMemo } from 'react'
import { buildLedger } from '../lib/ledger'
import { fmtDate, modeLabel, money } from '../lib/format'
import { t as tr } from '../lib/i18n'
import { Empty, Row, RowList, Table, Td, Th, cx } from './ui'

const describe = (e) => (e.kind === 'bill'
  ? { title: e.title, note: e.period }
  : { title: tr(e.partial ? 'Part payment received' : 'Payment received'), note: [e.title, modeLabel(e.mode), e.receipt].filter(Boolean).join(', ') })

/** A client's passbook: every bill and payment in date order, with the balance after each one. */
export default function LedgerView({ payments }) {
  const L = useMemo(() => buildLedger(payments), [payments])
  if (!L.entries.length && !L.upcoming.length) return <Empty title="No bills yet" />
  return (
    <>
      <dl className="flex flex-wrap gap-x-6 gap-y-1 px-4 py-4 text-sm sm:px-5">
        {[['Total billed', L.totalBilled], ['Total received', L.totalReceived], [L.balance < 0 ? 'Paid in advance' : 'Balance due today', Math.abs(L.balance), L.balance > 0 && 'text-red-700']].map(([l, v, tone]) => (
          <div key={l} className="flex gap-1.5"><dt className="text-slate-600">{tr(l)}</dt><dd className={cx('font-semibold tabular-nums', tone || 'text-slate-900')}>{money(v)}</dd></div>
        ))}
      </dl>
      {L.entries.length > 0 && (
        <>
          <div className="max-sm:hidden">
            <Table>
              <thead className="border-y border-slate-200 bg-slate-50">
                <tr><Th>Date</Th><Th>Details</Th><Th className="text-right">Bill</Th><Th className="text-right">Received</Th><Th className="text-right">Balance</Th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {L.entries.map((e) => {
                  const d = describe(e)
                  return (
                    <tr key={e.id}>
                      <Td className="whitespace-nowrap text-slate-600">{fmtDate(e.date)}</Td>
                      <Td><div className="font-medium text-slate-900">{d.title}</div><div className="text-[13px] text-slate-500">{d.note}</div></Td>
                      <Td className="text-right tabular-nums">{e.kind === 'bill' && money(e.amount)}</Td>
                      <Td className="text-right tabular-nums text-emerald-700">{e.kind === 'payment' && money(e.amount)}</Td>
                      <Td className="text-right font-semibold tabular-nums">{money(e.balance)}</Td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          </div>
          <RowList className="border-t border-slate-100 sm:hidden">
            {L.entries.map((e) => {
              const d = describe(e)
              return <Row key={e.id} title={d.title} detail={[fmtDate(e.date), d.note].filter(Boolean).join(', ')} amount={`${e.kind === 'bill' ? '' : '-'}${money(e.amount)}`}
                amountClass={cx(e.kind === 'payment' && 'text-emerald-700')} amountNote={tr('balance {amount}', { amount: money(e.balance) })} />
            })}
          </RowList>
        </>
      )}
      {L.upcoming.length > 0 && (
        <>
          <h3 className="border-y border-slate-100 bg-slate-50 px-4 py-1.5 text-xs font-medium text-slate-600 sm:px-5">{tr('Not due yet, {amount}', { amount: money(L.upcomingTotal) })}</h3>
          <RowList>{L.upcoming.map((b) => <Row key={b.id} title={b.title} detail={b.period} amount={money(b.amount)} amountNote={fmtDate(b.due_date)} />)}</RowList>
        </>
      )}
    </>
  )
}
