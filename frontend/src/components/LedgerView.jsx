import { useMemo } from 'react'
import { MessageCircle } from 'lucide-react'
import { buildLedger } from '../lib/ledger'
import { fmtDate, label, money } from '../lib/format'
import { t } from '../lib/i18n'
import { Button, Card, CardHeader, Empty, Table, Td, Th } from './ui'

/** Passbook-style account for one client: bills, payments received and the running balance. */
export default function LedgerView({ payments, onWhatsApp }) {
  const L = useMemo(() => buildLedger(payments), [payments])
  const balanceTone = L.balance > 0 ? 'text-red-600' : L.balance < 0 ? 'text-emerald-600' : 'text-slate-900'

  return (
    <Card>
      <CardHeader title={t('Account ledger')} subtitle={t('Every bill and payment in date order, with the running balance.')}
        action={onWhatsApp && <Button size="sm" icon={MessageCircle} onClick={onWhatsApp}>{t('WhatsApp statement')}</Button>} />
      <div className="grid grid-cols-3 gap-3 px-5 pt-4">
        <div><div className="text-xs text-slate-500">{t('Total billed')}</div><div className="text-lg font-semibold tabular-nums">{money(L.totalBilled)}</div></div>
        <div><div className="text-xs text-slate-500">{t('Total received')}</div><div className="text-lg font-semibold tabular-nums text-emerald-600">{money(L.totalReceived)}</div></div>
        <div>
          <div className="text-xs text-slate-500">{t('Balance due today')}</div>
          <div className={`text-lg font-semibold tabular-nums ${balanceTone}`}>{L.balance < 0 ? `${money(-L.balance)} ${t('Paid in advance')}` : L.balance === 0 ? t('Nil') : money(L.balance)}</div>
        </div>
      </div>
      {L.entries.length === 0 ? <Empty title={t('No bills yet')} /> : (
        <div className="mt-4">
          <Table>
            <thead className="border-y border-slate-100 bg-slate-50/60">
              <tr><Th>{t('Date')}</Th><Th>{t('Particulars')}</Th><Th className="text-right">{t('Bill')}</Th><Th className="text-right">{t('Received')}</Th><Th className="text-right">{t('Balance')}</Th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {L.entries.map((e) => (
                <tr key={e.id} className={e.kind === 'payment' ? 'bg-emerald-50/30' : ''}>
                  <Td className="whitespace-nowrap text-slate-600">{fmtDate(e.date)}</Td>
                  <Td>
                    {e.kind === 'bill' ? (
                      <><div className="text-slate-800">{e.title}</div><div className="text-xs text-slate-500">{e.period}</div></>
                    ) : (
                      <><div className="text-emerald-700">{t('Received')}{e.partial ? ` (${t('Part paid')})` : ''}</div>
                        <div className="text-xs text-slate-500">{[e.title, e.receipt, e.mode && (e.mode === 'upi' ? 'UPI' : label(e.mode))].filter(Boolean).join(' · ')}</div></>
                    )}
                  </Td>
                  <Td className="text-right tabular-nums">{e.kind === 'bill' ? money(e.amount) : ''}</Td>
                  <Td className="text-right tabular-nums text-emerald-700">{e.kind === 'payment' ? money(e.amount) : ''}</Td>
                  <Td className={`text-right font-medium tabular-nums ${e.balance > 0 ? 'text-slate-900' : 'text-emerald-700'}`}>{money(e.balance)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
      {L.upcoming.length > 0 && (
        <div className="border-t border-slate-100 p-5">
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">{t('Upcoming (not yet due)')} · {money(L.upcomingTotal)}</div>
          <ul className="space-y-1 text-sm">
            {L.upcoming.map((b) => (
              <li key={b.id} className="flex justify-between gap-3">
                <span className="text-slate-700">{b.title} <span className="text-slate-400">· {b.period} · {fmtDate(b.due_date)}</span></span>
                <span className="tabular-nums">{money(b.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}

