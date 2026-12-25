import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Inbox, Loader2, X, XCircle } from 'lucide-react'
import { label } from '../lib/format'

export const cx = (...c) => c.filter(Boolean).join(' ')

// ---- Buttons ---------------------------------------------------------------
const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-600 shadow-sm shadow-brand/20',
  dark: 'bg-navy text-white hover:bg-navy-2',
  secondary: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  ghost: 'text-slate-600 hover:bg-slate-100',
  soft: 'bg-brand-50 text-brand-600 hover:bg-emerald-100',
}
export function Button({ variant = 'primary', size = 'md', icon: Icon, loading, className, children, ...rest }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
        size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm',
        VARIANTS[variant],
        className,
      )}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon && <Icon className={size === 'sm' ? 'size-3.5' : 'size-4'} />}
      {children}
    </button>
  )
}

export const IconButton = ({ icon: Icon, title, className, ...rest }) => (
  <button
    title={title}
    aria-label={title}
    {...rest}
    className={cx('grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition', className)}
  >
    <Icon className="size-4" />
  </button>
)

// ---- Layout bits --------------------------------------------------------------
export const Card = ({ className, children, ...rest }) => (
  <div {...rest} className={cx('rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]', className)}>
    {children}
  </div>
)

export const CardHeader = ({ title, subtitle, action }) => (
  <div className="flex items-start justify-between gap-3 px-5 pt-5">
    <div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
    </div>
    {action}
  </div>
)

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
      {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
)

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  red: 'bg-red-50 text-red-700 ring-red-600/15',
  blue: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  slate: 'bg-slate-100 text-slate-600 ring-slate-500/10',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15',
}
export const Badge = ({ tone = 'slate', children, className }) => (
  <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap', TONES[tone], className)}>
    {children}
  </span>
)

const STATUS_TONE = {
  paid: 'green', active: 'green', completed: 'green', sent: 'green', simulated: 'blue',
  pending: 'amber', in_progress: 'blue', paused: 'amber', disabled: 'slate',
  overdue: 'red', failed: 'red', cancelled: 'red', expired: 'slate',
  high: 'red', medium: 'amber', low: 'slate', online: 'violet', offline: 'slate',
  part_paid: 'blue', balance: 'amber',
}
export const StatusBadge = ({ status }) => <Badge tone={STATUS_TONE[status] || 'slate'}>{label(status)}</Badge>

export function Spinner({ className }) {
  return (
    <div className={cx('grid place-items-center py-16 text-slate-400', className)}>
      <Loader2 className="size-6 animate-spin" />
    </div>
  )
}

export const Empty = ({ title = 'Nothing here yet', hint, action, icon: Icon = Inbox }) => (
  <div className="grid place-items-center px-6 py-14 text-center">
    <div className="mb-3 grid size-12 place-items-center rounded-full bg-slate-100 text-slate-400">
      <Icon className="size-5" />
    </div>
    <p className="text-sm font-medium text-slate-700">{title}</p>
    {hint && <p className="mt-1 max-w-sm text-sm text-slate-500">{hint}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
)

export const ErrorBox = ({ error, onRetry }) => (
  <div className="m-4 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
    <XCircle className="size-5 shrink-0" />
    <span className="flex-1">{error?.message || 'Failed to load.'}</span>
    {onRetry && <Button size="sm" variant="secondary" onClick={onRetry}>Retry</Button>}
  </div>
)

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            'flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition',
            value === t.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800',
          )}
        >
          {t.label}
          {t.count != null && (
            <span className={cx('rounded-full px-1.5 text-[11px]', value === t.value ? 'bg-slate-100' : 'bg-slate-200/70')}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}

// ---- Form fields --------------------------------------------------------------
const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-slate-50'

export function Field({ label: text, error, hint, children, className }) {
  return (
    <label className={cx('block', className)}>
      {text && <span className="mb-1 block text-xs font-medium text-slate-600">{text}</span>}
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  )
}
export const Input = ({ label: l, error, hint, className, ...rest }) => (
  <Field label={l} error={error} hint={hint} className={className}>
    <input {...rest} className={cx(inputCls, error && 'border-red-300')} />
  </Field>
)
export const Textarea = ({ label: l, error, hint, className, ...rest }) => (
  <Field label={l} error={error} hint={hint} className={className}>
    <textarea rows={3} {...rest} className={cx(inputCls, error && 'border-red-300')} />
  </Field>
)
export const Select = ({ label: l, error, hint, className, children, ...rest }) => (
  <Field label={l} error={error} hint={hint} className={className}>
    <select {...rest} className={cx(inputCls, error && 'border-red-300')}>
      {children}
    </select>
  </Field>
)
export const Toggle = ({ checked, onChange, label: l, hint }) => (
  <label className="flex cursor-pointer items-start justify-between gap-4 py-2">
    <span>
      <span className="block text-sm font-medium text-slate-800">{l}</span>
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cx('relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-brand' : 'bg-slate-300')}
    >
      <span className={cx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
    </button>
  </label>
)

export const SearchInput = (props) => (
  <input
    type="search"
    {...props}
    className={cx(inputCls, 'sm:w-64', props.className)}
  />
)
export const FilterSelect = ({ className, children, ...rest }) => (
  <select {...rest} className={cx(inputCls.replace('w-full', ''), 'w-full sm:w-auto', className)}>
    {children}
  </select>
)

// ---- Modal ------------------------------------------------------------------
export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  const width = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl' }[size]
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="no-print absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cx('relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl', width)}>
        <div className="no-print flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <IconButton icon={X} title="Close" onClick={onClose} />
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="no-print safe-bottom flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', danger, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            loading={busy}
            onClick={async () => {
              setBusy(true)
              try { await onConfirm() } finally { setBusy(false) }
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        {danger && <AlertTriangle className="size-5 shrink-0 text-red-500" />}
        <p className="text-sm text-slate-600">{message}</p>
      </div>
    </Modal>
  )
}

// ---- Toasts ---------------------------------------------------------------------
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((message, tone = 'success') => {
    const id = Math.random()
    setItems((i) => [...i, { id, message, tone }])
    setTimeout(() => setItems((i) => i.filter((x) => x.id !== id)), 4000)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="no-print pointer-events-none fixed bottom-20 right-4 z-[60] flex flex-col gap-2 lg:bottom-6">
        {items.map((t) => (
          <div
            key={t.id}
            className={cx(
              'pointer-events-auto flex max-w-sm items-center gap-2 rounded-xl px-4 py-3 text-sm text-white shadow-lg',
              t.tone === 'error' ? 'bg-red-600' : 'bg-navy',
            )}
          >
            {t.tone === 'error' ? <XCircle className="size-4 shrink-0" /> : <CheckCircle2 className="size-4 shrink-0 text-brand" />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

// ---- Stat card ----------------------------------------------------------------
const ACCENTS = {
  green: 'bg-emerald-50 text-emerald-600',
  navy: 'bg-slate-900 text-white',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-red-50 text-red-600',
  blue: 'bg-sky-50 text-sky-600',
  violet: 'bg-violet-50 text-violet-600',
}
export function StatCard({ title, value, sub, icon: Icon, accent = 'green', onClick }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      onClick={onClick}
      className={cx(
        'rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        onClick && 'transition hover:border-slate-300 hover:shadow-md',
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{title}</span>
        <span className={cx('grid size-8 place-items-center rounded-lg', ACCENTS[accent])}>
          <Icon className="size-4" />
        </span>
      </div>
      <div className="mt-2 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
    </Tag>
  )
}

/** Table shell with consistent styling. */
export const Table = ({ children }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-[640px] text-left text-sm">{children}</table>
  </div>
)
export const Th = ({ children, className }) => (
  <th className={cx('whitespace-nowrap px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-slate-500', className)}>{children}</th>
)
export const Td = ({ children, className, ...rest }) => (
  <td {...rest} className={cx('px-4 py-3 align-middle', className)}>{children}</td>
)
