import { clientName, fmtDate, freqLabel, money, todayISO } from './format'
import { withLang } from './i18n'
import { buildLedger } from './ledger'

/**
 * Simple customer WhatsApp: the message and PDF statement are built here, then sent from the
 * owner's own WhatsApp (share sheet on a phone, or a wa.me chat link). No WhatsApp API involved.
 */

const sum = (rows) => Math.round(rows.reduce((t, p) => t + Number(p.amount || 0), 0) * 100) / 100
const isOverdue = (p) => p.status === 'pending' && p.due_date < todayISO()

/**
 * Totals for a client, or for one payment's period when `payment` is given
 * (a period can hold part-payments plus a pending balance, all with the same due date).
 */
export function buildStatement({ client, payments, payment }) {
  const live = payments.filter((p) => p.status !== 'cancelled')
  const rows = payment
    ? live.filter((p) => p.subscription_id === payment.subscription_id && p.due_date === payment.due_date)
    : live
  const paid = rows.filter((p) => p.status === 'paid')
  const pending = rows.filter((p) => p.status === 'pending')
  return {
    client,
    payment,
    rows: [...rows].sort((a, b) => (a.due_date === b.due_date ? a.id - b.id : a.due_date < b.due_date ? -1 : 1)),
    pending: [...pending].sort((a, b) => (a.due_date < b.due_date ? -1 : 1)),
    total: sum(rows),
    paid: sum(paid),
    remaining: sum(pending),
    overdue: sum(pending.filter(isOverdue)),
    ledger: payment ? null : buildLedger(payments),
  }
}

// Message wording in both languages (independent of the app's language: pick per customer).
const MSG = {
  en: {
    hello: (n) => `Hello ${n},`,
    forPayment: (title, period) => `Payment details for *${title}* (${period}):`,
    statement: (biz, date) => `Here is your payment statement from *${biz}* as of ${date}:`,
    total: 'Total amount', paid: 'Paid amount', remaining: 'Remaining amount', overdue: 'Overdue',
    pendingOne: 'Pending:', pendingAll: 'Pending payments:', due: 'due', overdueTag: ' (overdue)',
    more: (n) => `…and ${n} more (see the PDF)`, service: 'Service', yourService: 'your service',
    ask: 'Kindly clear the remaining amount at the earliest.', clear: 'All payments are clear. Thank you!',
    pdf: 'The statement PDF is attached.', thanks: 'Thank you,',
  },
  mr: {
    hello: (n) => `नमस्कार ${n},`,
    forPayment: (title, period) => `*${title}* (${period}) पेमेंटचा तपशील:`,
    statement: (biz, date) => `*${biz}* कडून तुमचा ${date} पर्यंतचा पेमेंट हिशोब:`,
    total: 'एकूण रक्कम', paid: 'भरलेली रक्कम', remaining: 'बाकी रक्कम', overdue: 'थकीत',
    pendingOne: 'बाकी:', pendingAll: 'बाकी पेमेंट:', due: 'देय', overdueTag: ' (थकीत)',
    more: (n) => `…आणखी ${n} (PDF मध्ये बघा)`, service: 'सर्व्हिस', yourService: 'तुमची सर्व्हिस',
    ask: 'कृपया बाकी रक्कम लवकरात लवकर भरावी.', clear: 'सगळे पेमेंट पूर्ण झाले आहेत. धन्यवाद!',
    pdf: 'हिशोबाची PDF सोबत जोडली आहे.', thanks: 'धन्यवाद,',
  },
}

export function buildMessage(st, issuer, lang = 'en') {
  const m = MSG[lang] || MSG.en
  const name = st.client.name || clientName(st.client)
  const lines = [m.hello(name), '']
  if (st.payment) {
    const p = st.payment
    lines.push(m.forPayment(p.subscription?.title || m.yourService, p.period_label || fmtDate(p.due_date)), '')
  } else {
    lines.push(m.statement(issuer.name, fmtDate(todayISO())), '')
  }
  lines.push(`${m.total}: *${money(st.total)}*`, `${m.paid}: *${money(st.paid)}*`, `${m.remaining}: *${money(st.remaining)}*`)
  if (st.overdue > 0) lines.push(`${m.overdue}: *${money(st.overdue)}*`)
  if (st.pending.length) {
    lines.push('', st.payment ? m.pendingOne : m.pendingAll)
    st.pending.slice(0, 10).forEach((p) => {
      lines.push(`• ${p.subscription?.title || m.service}: ${money(p.amount)}, ${m.due} ${fmtDate(p.due_date)}${isOverdue(p) ? m.overdueTag : ''}`)
    })
    if (st.pending.length > 10) lines.push(m.more(st.pending.length - 10))
  }
  lines.push('', st.remaining > 0 ? m.ask : m.clear, m.pdf, '', m.thanks, issuer.name, issuer.whatsapp ? `WhatsApp: ${issuer.whatsapp}` : '')
  return lines.join('\n').trim()
}

// The PDF's built-in font has no ₹ glyph, so amounts there use "Rs.".
const rs = (v) => `Rs. ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v || 0))}`

/** Builds the PDF statement. The PDF library is loaded on first use to keep the app bundle small. */
export async function buildPdf(st, issuer) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  // Always English: the PDF's built-in font cannot draw Marathi (Devanagari) letters.
  return withLang('en', () => renderPdf(jsPDF, autoTable, st, issuer))
}

function renderPdf(jsPDF, autoTable, st, issuer) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const c = st.client

  doc.setFont('helvetica', 'bold').setFontSize(18).text(issuer.name || '', 40, 50)
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(100)
  if (issuer.whatsapp) doc.text(`WhatsApp: ${issuer.whatsapp}`, 40, 66)
  doc.setFontSize(14).setTextColor(0).setFont('helvetica', 'bold').text('Payment Statement', W - 40, 50, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(100).text(`Date: ${fmtDate(todayISO())}`, W - 40, 66, { align: 'right' })
  doc.setDrawColor(220).line(40, 80, W - 40, 80)

  doc.setTextColor(100).text('Bill to', 40, 100)
  doc.setTextColor(0).setFontSize(11).setFont('helvetica', 'bold').text(clientName(c), 40, 115)
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(80)
  doc.text([c.business_name ? c.name : null, c.mobile, c.address].filter(Boolean), 40, 129)
  if (st.payment) {
    doc.setTextColor(100).text('For', W / 2, 100)
    doc.setTextColor(0).setFontSize(10).text([st.payment.subscription?.title || '', st.payment.period_label || ''], W / 2, 115)
  }

  // Summary boxes
  const boxes = [['Total amount', st.total], ['Paid amount', st.paid], ['Remaining amount', st.remaining]]
  if (st.overdue > 0) boxes.push(['Overdue', st.overdue])
  const gap = 10, bw = (W - 80 - gap * (boxes.length - 1)) / boxes.length, by = 170
  boxes.forEach(([label, v], i) => {
    const x = 40 + i * (bw + gap)
    doc.setFillColor(246, 247, 249).roundedRect(x, by, bw, 50, 6, 6, 'F')
    doc.setFontSize(8).setTextColor(100).text(label, x + 10, by + 18)
    doc.setFontSize(12).setFont('helvetica', 'bold').setTextColor(label === 'Remaining amount' || label === 'Overdue' ? 180 : 0, label === 'Paid amount' ? 120 : 0, 0)
      .text(rs(v), x + 10, by + 38)
    doc.setFont('helvetica', 'normal')
  })

  autoTable(doc, {
    startY: by + 70,
    head: [['Due date', 'Service', 'Period', 'Amount', 'Status', 'Paid on / Receipt']],
    body: st.rows.map((p) => [
      fmtDate(p.due_date),
      `${p.subscription?.title || ''}${p.subscription?.billing_frequency ? `\n${freqLabel(p.subscription.billing_frequency)}` : ''}`,
      `${p.period_label || ''}${p.balance_of_id ? ' (balance)' : ''}`,
      rs(p.amount),
      p.status === 'paid' ? (p.is_partial ? 'Part paid' : 'Paid') : isOverdue(p) ? 'Overdue' : 'Pending',
      p.status === 'paid' ? `${fmtDate(p.paid_at)}${p.receipt_no ? `\n${p.receipt_no}` : ''}` : '-',
    ]),
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    columnStyles: { 3: { halign: 'right' } },
    margin: { left: 40, right: 40 },
    didParseCell: (d) => {
      if (d.section === 'body' && d.column.index === 4) {
        d.cell.styles.textColor = d.cell.raw === 'Overdue' ? [185, 28, 28] : d.cell.raw === 'Pending' ? [180, 83, 9] : [21, 128, 61]
      }
    },
  })

  if (st.ledger && st.ledger.entries.length) {
    const L = st.ledger
    let y0 = doc.lastAutoTable.finalY + 36
    if (y0 > doc.internal.pageSize.getHeight() - 160) { doc.addPage(); y0 = 50 }
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(0).text('Account ledger', 40, y0)
    doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(100)
      .text(`Total billed ${rs(L.totalBilled)}   |   Total received ${rs(L.totalReceived)}   |   Balance due today ${rs(L.balance)}`, 40, y0 + 14)
    autoTable(doc, {
      startY: y0 + 24,
      head: [['Date', 'Particulars', 'Bill', 'Received', 'Balance']],
      body: L.entries.map((e) => [
        fmtDate(e.date),
        e.kind === 'bill'
          ? `${e.title}${e.period ? ` - ${e.period}` : ''}`
          : `Payment received${e.receipt ? ` (${e.receipt})` : ''}${e.mode ? `, ${e.mode === 'upi' ? 'UPI' : e.mode.replace('_', ' ')}` : ''}`,
        e.kind === 'bill' ? rs(e.amount) : '',
        e.kind === 'payment' ? rs(e.amount) : '',
        rs(e.balance),
      ]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
      columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right', fontStyle: 'bold' } },
      margin: { left: 40, right: 40 },
    })
    if (L.upcoming.length) {
      doc.setFontSize(8.5).setTextColor(100).text(
        `Upcoming, not yet due: ${L.upcoming.map((b) => `${b.title} ${rs(b.amount)} on ${fmtDate(b.due_date)}`).join('; ')}`,
        40, doc.lastAutoTable.finalY + 16, { maxWidth: W - 80 })
    }
  }

  const y = doc.lastAutoTable.finalY + 40
  doc.setFontSize(9).setTextColor(120).text('Thank you for your business.', W / 2, y, { align: 'center' })
  return doc
}

export const pdfFileName = (st) =>
  `Statement-${clientName(st.client).replace(/[^\w]+/g, '-').replace(/^-|-$/g, '')}-${todayISO()}.pdf`

/** Indian 10-digit numbers get the 91 country code; wa.me wants digits only. */
export function waNumber(n) {
  let d = String(n || '').replace(/\D/g, '').replace(/^0+/, '')
  if (d.length === 10) d = `91${d}`
  return d
}

export const waLink = (phone, text) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`

export const canSharePdf = (file) => typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [file] })

export function downloadBlob(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
