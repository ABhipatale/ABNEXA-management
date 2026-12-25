import { todayISO } from './format'

const r2 = (n) => Math.round(n * 100) / 100

/**
 * A client's account ledger, like a bank passbook: bills (debits) and payments received (credits)
 * in date order with a running balance.
 *
 * One bill per billing period: a part-payment and the balances split from it are one bill whose
 * amount is the sum of the chain. A bill counts once it is due, or earlier if something was already
 * paid toward it (then it is dated at that first payment). Bills not due yet and untouched are "upcoming".
 */
export function buildLedger(payments, today = todayISO()) {
  const live = payments.filter((p) => p.status !== 'cancelled')
  const byId = new Map(live.map((p) => [p.id, p]))
  const rootOf = (p) => {
    let r = p
    for (let i = 0; i < 50 && r.balance_of_id && byId.has(r.balance_of_id); i++) r = byId.get(r.balance_of_id)
    return r
  }

  const bills = new Map()
  live.forEach((p) => {
    const root = rootOf(p)
    const b = bills.get(root.id) || {
      kind: 'bill', id: `b${root.id}`, date: root.due_date, due_date: root.due_date,
      title: root.subscription?.title || '', period: root.period_label || '', amount: 0, firstPaid: null,
    }
    b.amount = r2(b.amount + Number(p.amount || 0))
    if (p.status === 'paid' && p.paid_at && (!b.firstPaid || p.paid_at < b.firstPaid)) b.firstPaid = p.paid_at
    bills.set(root.id, b)
  })

  const receipts = live.filter((p) => p.status === 'paid').map((p) => ({
    kind: 'payment', id: `p${p.id}`, date: p.paid_at, title: p.subscription?.title || '', period: p.period_label || '',
    amount: Number(p.amount || 0), receipt: p.receipt_no, method: p.payment_method, mode: p.payment_mode, partial: !!p.is_partial,
  }))

  const counted = []
  const upcoming = []
  bills.forEach((b) => {
    if (b.due_date <= today) counted.push(b)
    else if (b.firstPaid) counted.push({ ...b, date: b.firstPaid })
    else upcoming.push(b)
  })

  const entries = [...counted, ...receipts].sort((a, b) =>
    a.date === b.date ? (a.kind === b.kind ? 0 : a.kind === 'bill' ? -1 : 1) : a.date < b.date ? -1 : 1)
  let bal = 0
  entries.forEach((e) => { bal = r2(bal + (e.kind === 'bill' ? e.amount : -e.amount)); e.balance = bal })

  return {
    entries,
    upcoming: upcoming.sort((a, b) => (a.due_date < b.due_date ? -1 : 1)),
    totalBilled: r2(counted.reduce((s, b) => s + b.amount, 0)),
    totalReceived: r2(receipts.reduce((s, p) => s + p.amount, 0)),
    balance: bal,
    upcomingTotal: r2(upcoming.reduce((s, b) => s + b.amount, 0)),
  }
}
