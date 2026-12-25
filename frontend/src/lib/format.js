import { t as tr, tn } from './i18n'

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export const money = (v) => {
  const n = Number(v || 0)
  return `${n < 0 ? '-' : ''}₹${inr.format(Math.abs(n))}`
}
export const moneyCompact = (v) => {
  const n = Number(v || 0)
  if (n < 0) return `-${moneyCompact(-n)}`
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(1)}Cr`
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(1)}L`
  if (n >= 1e4) return `₹${(n / 1e3).toFixed(0)}k`
  return `₹${inr.format(n)}`
}

/** Parse "YYYY-MM-DD" as a *local* date (avoids the UTC off-by-one on new Date(str)). */
export const parseDate = (s) => {
  if (!s) return null
  if (s instanceof Date) return s
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const toISO = (d) => {
  const x = d instanceof Date ? d : parseDate(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
export const todayISO = () => toISO(new Date())
export const addDays = (iso, n) => {
  const d = parseDate(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export const fmtDate = (s, opts = { day: '2-digit', month: 'short', year: 'numeric' }) =>
  s ? parseDate(s).toLocaleDateString('en-IN', opts) : tr('Not set')
export const fmtDateTime = (s) =>
  s ? new Date(s).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : tr('Not set')

export const daysFromToday = (iso) => {
  const a = parseDate(iso)
  const t = parseDate(todayISO())
  return Math.round((a - t) / 86400000)
}
/** "3 days late", "today", "in 5 days": how a due date reads next to an amount. */
export const dueText = (iso) => {
  const n = daysFromToday(iso)
  if (n < 0) return tn(-n, '{n} day late', '{n} days late')
  return n === 0 ? tr('today') : n === 1 ? tr('tomorrow') : tr('in {n} days', { n })
}
export const modeLabel = (m) => tr({ upi: 'UPI', bank_transfer: 'Bank', cash: 'Cash', other: 'Other' }[m] || label(m))

export const label = (s) => (s ? tr(String(s).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())) : '')
export const clientName = (c) => c?.business_name || c?.name || ''

export const FREQUENCIES = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'one_time', label: 'One time' },
  { value: 'custom', label: 'Custom' },
]
export const freqLabel = (f) => tr(FREQUENCIES.find((x) => x.value === f)?.label || label(f))

export function downloadCSV(filename, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}
