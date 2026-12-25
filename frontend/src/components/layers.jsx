import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { t as tr, tx } from '../lib/i18n'
import { IconButton, cx } from './ui'

// Everything that opens on top of the page (modals, side panels, menus), in opening order.
// Only the top one reacts to Escape and can be focused; the page behind does not scroll.
const stack = []

function sync() {
  const root = document.getElementById('root')
  if (root) root.inert = stack.length > 0
  stack.forEach((l, i) => { if (l.el) l.el.inert = i < stack.length - 1 })
  document.body.style.overflow = stack.length ? 'hidden' : ''
}

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && stack.length) {
      e.preventDefault()
      stack[stack.length - 1].close()
    }
  })
}

/** Registers a layer while mounted; returns the ref for its outermost element. */
function useLayer(onClose) {
  const ref = useRef(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })

  useEffect(() => {
    const opener = document.activeElement
    const layer = { el: ref.current, close: () => close.current?.() }
    stack.push(layer)
    sync()
    const body = ref.current?.querySelector('[data-layer-body]')
    const target = body?.querySelector('[data-autofocus]') || body?.querySelector('input:not([type="date"]):not([type="radio"]):not([type="checkbox"]):not([type="file"]), textarea') || ref.current
    target?.focus({ preventScroll: true })
    return () => {
      stack.splice(stack.indexOf(layer), 1)
      sync()
      if (opener?.isConnected) opener.focus?.({ preventScroll: true })
    }
  }, [])

  return ref
}

// React events bubble through portals; stop them so a click in a modal never reaches a row behind it.
const stop = (e) => e.stopPropagation()

function Shell({ onClose, className, panel, label, children, dim = true }) {
  const ref = useLayer(onClose)
  return createPortal(
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} onClick={stop} className={cx('fade-in fixed inset-0 z-50 flex outline-none', className)}>
      <div className={cx('no-print absolute inset-0', dim && 'bg-slate-900/45')} onClick={onClose} />
      <div className={cx('relative flex flex-col bg-white shadow-lg', panel)}>{children}</div>
    </div>,
    document.body,
  )
}

const Head = ({ title, onClose, actions }) => (
  <div className="no-print flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
    <h2 className="min-w-0 truncate text-base font-semibold text-slate-900">{title}</h2>
    <div className="flex items-center gap-1">{actions}<IconButton icon={X} title="Close" onClick={onClose} /></div>
  </div>
)

/** Dialog. With `onSubmit` it is a form: Enter saves, and the footer's submit button triggers it. */
/* The title is translated here; Drawer titles are often a name, so those are passed in ready. */
export function Modal({ open = true, onClose, onSubmit, title, children, footer, size = 'md' }) {
  if (!open) return null
  const width = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl' }[size]
  const Tag = onSubmit ? 'form' : 'div'
  return (
    <Shell onClose={onClose} label={typeof title === 'string' ? tr(title) : undefined} className="items-end justify-center sm:items-center sm:p-4"
      panel={cx('max-h-[92vh] w-full rounded-t-xl sm:rounded-xl', width)}>
      <Head title={tx(title)} onClose={onClose} />
      <Tag className="flex min-h-0 flex-col" noValidate={onSubmit ? true : undefined}
        onSubmit={onSubmit && ((e) => { e.preventDefault(); e.stopPropagation(); onSubmit() })}>
        <div data-layer-body className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="no-print flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
      </Tag>
    </Shell>
  )
}

/** Side panel for looking something up without leaving the page. Full screen on a phone. */
export function Drawer({ onClose, title, actions, children }) {
  return (
    <Shell onClose={onClose} label={typeof title === 'string' ? title : undefined} className="justify-end" panel="h-full w-full sm:max-w-2xl sm:border-l sm:border-slate-200">
      <Head title={title} onClose={onClose} actions={actions} />
      <div data-layer-body className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </Shell>
  )
}

/** Dropdown list placed next to the element at `rect`. Items: { label, icon, onClick, danger }. */
export function MenuList({ rect, items, onClose }) {
  const ref = useLayer(onClose)
  const height = items.length * 40 + 8
  const up = rect.bottom + height > window.innerHeight
  return createPortal(
    <div ref={ref} tabIndex={-1} onClick={stop} className="fixed inset-0 z-50 outline-none">
      <div className="absolute inset-0" onClick={onClose} />
      <div role="menu" style={{ top: up ? Math.max(8, rect.top - height - 4) : rect.bottom + 4, right: Math.max(8, window.innerWidth - rect.right) }}
        className="absolute min-w-52 rounded-lg border border-slate-200 bg-white py-1 shadow-md">
        {items.map(({ label, icon: Icon, onClick, danger }) => (
          <button key={label} type="button" role="menuitem" onClick={() => { onClose(); onClick() }}
            className={cx('flex h-10 w-full items-center gap-2.5 px-3 text-left text-sm hover:bg-slate-100', danger ? 'text-red-700' : 'text-slate-700')}>
            {Icon && <Icon className="size-4 shrink-0" />}{tr(label)}
          </button>
        ))}
      </div>
    </div>,
    document.body,
  )
}
