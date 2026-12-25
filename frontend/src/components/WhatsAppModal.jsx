import { useEffect, useMemo, useState } from 'react'
import { Download, MessageCircle, Share2 } from 'lucide-react'
import { useFetch } from '../lib/hooks'
import { clientName, money } from '../lib/format'
import { buildMessage, buildPdf, buildStatement, canSharePdf, downloadBlob, pdfFileName, waLink, waNumber } from '../lib/whatsapp'
import { Button, Modal, Spinner, Textarea, useToast } from './ui'
import { getLang, t } from '../lib/i18n'

/**
 * Send a customer their amounts (total / paid / remaining) plus a PDF statement over WhatsApp,
 * from the owner's own WhatsApp. With `payment`, the message can cover just that payment's period.
 */
export default function WhatsAppModal({ clientId, payment, onClose }) {
  const open = !!clientId
  const toast = useToast()
  const { data, loading } = useFetch(open ? `/clients/${clientId}` : null)
  const [scope, setScope] = useState('all')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [msgLang, setMsgLang] = useState(getLang())

  useEffect(() => { if (open) setScope(payment ? 'payment' : 'all') }, [open, payment])

  const ready = !!data && data.client?.id === Number(clientId)
  const st = useMemo(() => (ready
    ? buildStatement({ client: data.client, payments: data.payments, payment: scope === 'payment' ? data.payments.find((p) => p.id === payment?.id) || payment : null })
    : null), [ready, data, scope, payment])

  useEffect(() => { if (st) setText(buildMessage(st, data.issuer, msgLang)) }, [st, data, msgLang])

  // Build the PDF up front so the share call runs straight from the click (browsers require that).
  const [file, setFile] = useState(null)
  useEffect(() => {
    setFile(null)
    if (!st) return
    let live = true
    buildPdf(st, data.issuer)
      .then((doc) => { if (live) setFile(new File([doc.output('blob')], pdfFileName(st), { type: 'application/pdf' })) })
      .catch((e) => toast(`Could not build the PDF: ${e.message}`, 'error'))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st, data])

  const phone = data?.client?.whatsapp || data?.client?.mobile
  const shareable = file && canSharePdf(file)

  const share = async () => {
    setBusy(true)
    try {
      await navigator.clipboard?.writeText(text).catch(() => {})
      await navigator.share({ files: [file], text })
      toast('Shared — pick the customer in WhatsApp and send')
      onClose()
    } catch (e) {
      if (e.name !== 'AbortError') toast(`Could not share: ${e.message}`, 'error')
    } finally { setBusy(false) }
  }

  const openChat = () => {
    downloadBlob(file, file.name)
    window.open(waLink(phone, text), '_blank', 'noopener')
    toast('PDF downloaded — attach it in the WhatsApp chat, then send')
  }

  return (
    <Modal open={open} onClose={onClose} size="md" title={t('Send on WhatsApp')}
      footer={st && (
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="secondary" icon={Download} disabled={!file} onClick={() => downloadBlob(file, file.name)}>PDF</Button>
          {shareable && <Button variant="secondary" icon={Share2} loading={busy} onClick={share}>{t('Share PDF + message')}</Button>}
          <Button icon={MessageCircle} disabled={!phone || !file} onClick={openChat}>{t('Open chat')}{phone ? ` (${phone})` : ''}</Button>
        </div>
      )}>
      {!ready || loading ? <Spinner /> : (
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-3 text-sm">
            <div className="font-medium text-slate-900">{clientName(data.client)}</div>
            <div className="text-slate-500">
              To: {phone ? `+${waNumber(phone)}` : <span className="text-red-600">no WhatsApp or mobile number saved</span>}
              {' · '}From: your WhatsApp {data.issuer.whatsapp && `(${data.issuer.whatsapp})`}
            </div>
          </div>

          {payment && (
            <div className="grid grid-cols-2 gap-2">
              {[['payment', t('This payment only')], ['all', t('Full client statement')]].map(([k, l]) => (
                <button key={k} type="button" onClick={() => setScope(k)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium ${scope === k ? 'border-brand bg-brand-50 text-brand-600' : 'border-slate-200 text-slate-600'}`}>{l}</button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 text-center">
            {[[t('Total'), st.total, 'text-slate-900'], [t('Paid'), st.paid, 'text-emerald-600'], [t('Remaining'), st.remaining, 'text-amber-600']].map(([l, v, cls]) => (
              <div key={l} className="rounded-lg border border-slate-100 p-2">
                <div className="text-xs text-slate-500">{l}</div>
                <div className={`font-semibold tabular-nums ${cls}`}>{money(v)}</div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-slate-600">{t('Message language')}:</span>
            {[['en', 'English'], ['mr', 'मराठी']].map(([k, l]) => (
              <button key={k} type="button" onClick={() => setMsgLang(k)}
                className={`rounded-full border px-2.5 py-0.5 ${msgLang === k ? 'border-brand bg-brand-50 font-medium text-brand-600' : 'border-slate-200 text-slate-600'}`}>{l}</button>
            ))}
          </div>
          <Textarea label={t('Message (you can edit it)')} rows={10} value={text} onChange={(e) => setText(e.target.value)} />

          <p className="text-xs text-slate-500">
            {shareable
              ? <><b>Share PDF + message</b> sends both together: pick WhatsApp, then the customer. <b>Open chat</b> opens this customer's chat with the message filled in and downloads the PDF for you to attach.</>
              : <><b>Open chat</b> opens this customer's WhatsApp chat with the message filled in and downloads the PDF: attach it in the chat, then send. On your phone you also get a one-tap <b>Share PDF + message</b> button.</>}
          </p>
        </div>
      )}
    </Modal>
  )
}
