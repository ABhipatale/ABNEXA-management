import { createContext, useCallback, useContext, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, Inbox, Loader2, MoreHorizontal, Search, XCircle } from 'lucide-react'
import { label } from '../lib/format'
import { t as tr, tx } from '../lib/i18n'
import { MenuList, Modal } from './layers'

export { Drawer, Modal } from './layers'

// Text given to these components as a plain string (labels, titles, hints, button text) is translated here,
// so pages only call tr() for text they draw themselves or build from pieces.

export const cx = (...c) => c.filter(Boolean).join(' ')

// ---- Buttons ---------------------------------------------------------------
// One solid green button per screen. Everything else is outlined or plain, and icons are kept
// for actions that leave the app (call, WhatsApp, download, print), not for decoration.
const VARIANTS = {
  primary: 'border border-brand bg-brand text-white hover:border-brand-600 hover:bg-brand-600 active:bg-brand-700',
  secondary: 'border border-slate-300 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50 active:bg-slate-100',
  // Outlined, with the text coloured by where the money goes.
  moneyIn: 'border border-slate-300 bg-white text-brand hover:border-brand hover:bg-brand-50 active:bg-emerald-100',
  moneyOut: 'border border-slate-300 bg-white text-red-700 hover:border-red-700 hover:bg-red-50 active:bg-red-100',
  danger: 'border border-red-700 bg-red-700 text-white hover:border-red-800 hover:bg-red-800 active:bg-red-900',
  ghost: 'text-slate-700 hover:bg-slate-100 active:bg-slate-200',
  dangerGhost: 'text-red-700 hover:bg-red-50 active:bg-red-100',
}
/** The button look, for links that act as buttons (e.g. tel:). */
export const buttonClass = (variant = 'primary', size = 'md') => cx(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors disabled:pointer-events-none disabled:opacity-50',
  size === 'sm' ? 'h-8 min-w-18 px-3 text-[13px]' : 'h-10 px-4 text-sm',
  VARIANTS[variant],
)
export function Button({ variant = 'primary', size = 'md', icon: Icon, iconEnd: IconEnd, loading, className, children, ...rest }) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || loading} aria-busy={loading || undefined} className={cx(buttonClass(variant, size), className)}>
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon && <Icon className="size-4" />}
      {tx(children)}
      {IconEnd && <IconEnd className="-mr-1 size-4" />}
    </button>
  )
}

export const IconButton = ({ icon: Icon, title, className, ...rest }) => (
  <button
    type="button"
    title={tx(title)}
    aria-label={tx(title)}
    {...rest}
    className={cx('grid size-9 shrink-0 place-items-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200 disabled:opacity-40', className)}
  >
    <Icon className="size-4" />
  </button>
)

/** The "more" button on a row: keeps rarely used actions one click away. */
export function Menu({ items, title = 'More actions' }) {
  const [rect, setRect] = useState(null)
  const list = items.filter(Boolean)
  if (!list.length) return null
  return (
    <>
      <IconButton icon={MoreHorizontal} title={title} aria-haspopup="menu" onClick={(e) => setRect(e.currentTarget.getBoundingClientRect())} />
      {rect && <MenuList rect={rect} items={list} onClose={() => setRect(null)} />}
    </>
  )
}

/** Two to four choices joined into one control; the picked one is outlined and tinted. */
export function Segmented({ label: text, options, value, onChange, error }) {
  return (
    <div>
      {text && <span className="mb-1 block text-xs font-medium text-slate-600">{tx(text)}</span>}
      <div role="group" aria-label={tx(text)} className="flex">
        {options.map((o) => (
          <button key={String(o.value)} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
            className={cx('relative -ml-px h-10 flex-1 border px-2 text-sm transition-colors first:ml-0 first:rounded-l-md last:rounded-r-md focus-visible:z-20',
              value === o.value ? cx('z-10 font-semibold', o.activeClass || 'border-brand bg-brand-50 text-brand-600') : 'border-slate-300 bg-white font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900')}>
            {tx(o.label)}
          </button>
        ))}
      </div>
      {error && <span className="mt-1 block text-xs text-red-700">{error}</span>}
    </div>
  )
}

// ---- Layout bits --------------------------------------------------------------
export const Card = ({ className, children, ...rest }) => (
  <div {...rest} className={cx('rounded-xl border border-slate-200 bg-white', className)}>
    {children}
  </div>
)

export const CardHeader = ({ title, subtitle, action }) => (
  <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5">
    <div>
      <h2 className="text-[15px] font-semibold text-slate-900">{tx(title)}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{tx(subtitle)}</p>}
    </div>
    {action}
  </div>
)

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div className="max-lg:contents">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 max-lg:sr-only">{tx(title)}</h1>
      {subtitle && <p className="mt-0.5 text-sm text-slate-500">{tx(subtitle)}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:[&>*]:flex-1">{actions}</div>}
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
  <span className={cx('inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap', TONES[tone], className)}>
    {children}
  </span>
)

const STATUS_TONE = {
  paid: 'green', active: 'green', completed: 'green', sent: 'green', simulated: 'blue',
  pending: 'amber', in_progress: 'blue', paused: 'amber', disabled: 'slate',
  overdue: 'red', failed: 'red', cancelled: 'red', expired: 'slate',
  high: 'red', medium: 'amber', low: 'slate', online: 'violet', offline: 'slate',
  part_paid: 'blue', balance: 'amber', skipped: 'slate',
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
    <p className="text-sm font-medium text-slate-700">{tx(title)}</p>
    {hint && <p className="mt-1 max-w-sm text-sm text-slate-500">{tx(hint)}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
)

export const ErrorBox = ({ error, onRetry }) => (
  <div className="m-4 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
    <XCircle className="size-5 shrink-0" />
    <span className="flex-1">{tr(error?.message || 'Failed to load.')}</span>
    {onRetry && <Button size="sm" variant="secondary" onClick={onRetry}>Retry</Button>}
  </div>
)

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="flex gap-5 overflow-x-auto border-b border-slate-200">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            '-mb-px flex h-11 items-center gap-1.5 whitespace-nowrap border-b-2 text-sm font-medium transition',
            value === t.value ? 'border-brand text-slate-900' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900',
          )}
        >
          {tr(t.label)}
          {t.count != null && <span className="text-xs tabular-nums text-slate-500">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

/**
 * One record in a list. The whole row is a real button (its hit area covers the row);
 * `actions` sit above it, so they stay separately clickable.
 */
export function Row({ onClick, title, badges, detail, amount, amountNote, amountClass, actions, hint }) {
  return (
    <li className={cx('relative flex items-center gap-3 px-4 py-3 sm:px-5', onClick && 'transition hover:bg-slate-50 has-[>div>button:active]:bg-slate-100')}>
      <div className="min-w-0 flex-1">
        {onClick ? (
          <button type="button" onClick={onClick} title={tx(hint)} className="block max-w-full truncate text-left text-sm font-medium text-slate-900 outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-brand">{title}</button>
        ) : <div className="truncate text-sm font-medium text-slate-900">{title}</div>}
        {detail && <div className="mt-0.5 truncate text-[13px] text-slate-500">{detail}</div>}
        {badges && <div className="mt-1 flex flex-wrap gap-1 empty:hidden">{badges}</div>}
      </div>
      {amount != null && (
        <div className="shrink-0 text-right">
          <div className={cx('text-sm font-semibold tabular-nums', amountClass || 'text-slate-900')}>{amount}</div>
          {amountNote && <div className="mt-0.5 text-xs text-slate-500">{amountNote}</div>}
        </div>
      )}
      {actions && <div className="relative z-[1] flex shrink-0 items-center gap-0.5">{actions}</div>}
    </li>
  )
}
/** Fixed-width places for a row's actions, so amounts and buttons line up down a list even when a row lacks one. */
export const ButtonSlot = ({ children }) => <div className="flex w-22 shrink-0 max-sm:hidden [&>*]:flex-1">{children}</div>
export const IconSlot = ({ children, className }) => <div className={cx('w-9 shrink-0', className)}>{children}</div>
export const RowList = ({ children, className }) => <ul className={cx('divide-y divide-slate-100', className)}>{children}</ul>

// ---- Form fields --------------------------------------------------------------
const inputCls =
  'w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:bg-slate-50'

export function Field({ label: text, error, hint, children, className }) {
  return (
    <label className={cx('block', className)}>
      {text && <span className="mb-1 block text-xs font-medium text-slate-600">{tx(text)}</span>}
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{tx(hint)}</span>}
      {error && <span className="mt-1 block text-xs text-red-700">{error}</span>}
    </label>
  )
}
export const Input = ({ label: l, error, hint, className, ...rest }) => (
  <Field label={l} error={error} hint={hint} className={className}>
    <input {...rest} placeholder={tx(rest.placeholder)} className={cx(inputCls, error && 'border-red-500')} />
  </Field>
)
export const Textarea = ({ label: l, error, hint, className, ...rest }) => (
  <Field label={l} error={error} hint={hint} className={className}>
    <textarea rows={3} {...rest} className={cx(inputCls, error && 'border-red-500')} />
  </Field>
)
export const Select = ({ label: l, error, hint, className, children, ...rest }) => (
  <Field label={l} error={error} hint={hint} className={className}>
    <select {...rest} className={cx(inputCls, error && 'border-red-500')}>
      {children}
    </select>
  </Field>
)
export const Toggle = ({ checked, onChange, label: l, hint }) => (
  <label className="flex cursor-pointer items-start justify-between gap-4 py-2">
    <span>
      <span className="block text-sm font-medium text-slate-800">{tx(l)}</span>
      {hint && <span className="block text-xs text-slate-500">{tx(hint)}</span>}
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

export const SearchInput = ({ className, ...props }) => (
  <div className={cx('relative w-full sm:w-72', className)}>
    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
    <input type="search" {...props} aria-label={tx(props.placeholder)} placeholder={tx(props.placeholder)} className={cx(inputCls, 'pl-9')} />
  </div>
)
export const FilterSelect = ({ className, children, ...rest }) => (
  <select {...rest} aria-label={tx(rest['aria-label'])} className={cx(inputCls, 'sm:w-auto', className)}>
    {children}
  </select>
)

// ---- Confirm ---------------------------------------------------------------
export function ConfirmModal({ open = true, title, message, confirmLabel = 'Confirm', danger, onConfirm, onClose }) {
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
      <p className="text-sm text-slate-700">{tx(message)}</p>
    </Modal>
  )
}

// ---- Toasts ---------------------------------------------------------------------
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

/** toast(message, tone?, action?) where action = { label, onClick } adds a button, e.g. "View receipt". */
export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const drop = (id) => setItems((i) => i.filter((x) => x.id !== id))
  const push = useCallback((message, tone = 'success', action) => {
    const id = Math.random()
    setItems((i) => [...i.slice(-2), { id, message, tone, action }])
    setTimeout(() => drop(id), action || tone === 'error' ? 7000 : 4000)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      {createPortal(
        <div role="status" className="no-print pointer-events-none fixed inset-x-4 bottom-24 z-[60] flex flex-col items-center gap-2 lg:bottom-6">
          {items.map((t) => (
            <div key={t.id} className={cx('fade-in pointer-events-auto flex max-w-md items-center gap-3 rounded-lg px-4 py-3 text-sm text-white shadow-md', t.tone === 'error' ? 'bg-red-700' : 'bg-navy')}>
              {t.tone === 'error' ? <XCircle className="size-4 shrink-0" /> : <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />}
              <span>{tx(t.message)}</span>
              {t.action && <button type="button" onClick={() => { drop(t.id); t.action.onClick() }} className="shrink-0 font-semibold text-emerald-300 underline underline-offset-2 hover:text-white">{tx(t.action.label)}</button>}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastCtx.Provider>
  )
}

// ---- Figures ----------------------------------------------------------------
/** A row of related totals in one frame. Each may be clickable: { label, value, note, tone, onClick, active }. */
export function Figures({ items, className }) {
  const tone = { green: 'text-emerald-700', red: 'text-red-700', amber: 'text-amber-700' }
  return (
    <div className={cx('grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200', items.length % 2 && '[&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1',
      { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4' }[items.length], className)}>
      {items.map((f) => {
        const Tag = f.onClick ? 'button' : 'div'
        return (
          <Tag key={f.label} type={f.onClick && 'button'} onClick={f.onClick} aria-pressed={f.active}
            className={cx('flex flex-col px-4 py-3.5 text-left focus-visible:-outline-offset-2 sm:px-5', f.active ? 'bg-brand-50' : 'bg-white', f.onClick && 'transition hover:bg-slate-50 active:bg-slate-100')}>
            <div className="text-[13px] text-slate-600">{tx(f.label)}</div>
            <div className={cx('mt-1 text-xl font-semibold tabular-nums tracking-tight', tone[f.tone] || 'text-slate-900')}>{f.value}</div>
            {f.note && <div className="mt-0.5 text-xs text-slate-500">{tx(f.note)}</div>}
          </Tag>
        )
      })}
    </div>
  )
}

/** Table shell with consistent styling. */
export const Table = ({ children }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">{children}</table>
  </div>
)
export const Th = ({ children, className }) => (
  <th className={cx('whitespace-nowrap px-3 py-2.5 first:pl-4 last:pr-4 sm:px-5 sm:first:pl-5 sm:last:pr-5 text-xs font-medium text-slate-500', className)}>{tx(children)}</th>
)
export const Td = ({ children, className, ...rest }) => (
  <td {...rest} className={cx('px-3 py-3 align-middle first:pl-4 last:pr-4 sm:px-5 sm:first:pl-5 sm:last:pr-5', className)}>{children}</td>
)
