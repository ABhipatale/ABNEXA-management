import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3, Bell, Briefcase, CreditCard, Globe, LayoutDashboard, LogOut, Menu, Package,
  Plus, Repeat, Settings as SettingsIcon, Users, Wallet, Wrench, X,
} from 'lucide-react'
import { useAuth } from '../auth'
import { api } from '../lib/api'
import { cx } from './ui'
import NewWorkModal from './NewWork'
import { getLang, setLang, t } from '../lib/i18n'

/** Open the "New work" form from anywhere: window.dispatchEvent(new Event('abnexa:new-work')) */
export const openNewWork = () => window.dispatchEvent(new Event('abnexa:new-work'))

// Everyday pages first; set-up and rarely used pages under "More".
const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/dues', label: 'Dues', icon: Wallet },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/hosting', label: 'Hosting & Domains', icon: Globe },
  { to: '/work-history', label: 'Work History', icon: Wrench },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/services', label: 'Products & Services', icon: Package, more: true },
  { to: '/subscriptions', label: 'Client services', icon: Repeat, more: true },
  { to: '/notifications', label: 'Notifications', icon: Bell, more: true },
  { to: '/settings', label: 'Settings', icon: SettingsIcon, more: true },
]
const BOTTOM = ['/', '/dues', '/clients', '/payments']

function LangSwitch({ dark = true }) {
  return (
    <div className={cx('flex items-center gap-1 rounded-lg p-0.5 text-xs', dark ? 'bg-white/5' : 'bg-slate-100')}>
      {[['en', 'EN'], ['mr', 'मराठी']].map(([k, l]) => (
        <button key={k} type="button" onClick={() => getLang() !== k && setLang(k)}
          className={cx('flex-1 rounded-md px-2 py-1 font-medium', getLang() === k ? (dark ? 'bg-white/15 text-white' : 'bg-white text-slate-900 shadow-sm') : (dark ? 'text-slate-400 hover:text-white' : 'text-slate-500'))}>{l}</button>
      ))}
    </div>
  )
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-8 place-items-center rounded-lg bg-brand text-navy">
        <Briefcase className="size-4" strokeWidth={2.5} />
      </div>
      <div className="leading-tight">
        <div className="text-sm font-semibold text-white">Abnexa</div>
        <div className="text-[11px] text-slate-400">ServiceHub</div>
      </div>
    </div>
  )
}

function NavList({ onNavigate, unread }) {
  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
      {NAV.map(({ to, label, icon: Icon, end, more }, i) => (
        <div key={to}>
        {more && !NAV[i - 1]?.more && <div className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{t('More')}</div>}
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cx(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
              isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon className={cx('size-4', isActive && 'text-brand')} />
              <span className="flex-1">{t(label)}</span>
              {to === '/notifications' && unread > 0 && (
                <span className="rounded-full bg-brand px-1.5 text-[11px] font-semibold text-navy">{unread}</span>
              )}
            </>
          )}
        </NavLink>
        </div>
      ))}
    </nav>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const [drawer, setDrawer] = useState(false)
  const [unread, setUnread] = useState(0)
  const [quick, setQuick] = useState(false)
  const [newWork, setNewWork] = useState(false)
  useEffect(() => {
    const open = () => setNewWork(true)
    window.addEventListener('abnexa:new-work', open)
    return () => window.removeEventListener('abnexa:new-work', open)
  }, [])
  const loc = useLocation()
  const nav = useNavigate()

  useEffect(() => {
    setDrawer(false)
    setQuick(false)
    api.get('/notifications').then((d) => setUnread(d.unread)).catch(() => {})
  }, [loc.pathname])

  const current = NAV.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)))

  return (
    <div className="min-h-full lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-navy lg:flex">
        <div className="px-5 py-5"><Brand /></div>
        <div className="px-3 pb-2">
          <button onClick={() => setNewWork(true)} className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-navy hover:opacity-90">
            <Plus className="size-4" /> {t('New work')}
          </button>
        </div>
        <NavList unread={unread} />
        <div className="border-t border-white/10 p-3">
          <div className="mb-2"><LangSwitch /></div>
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <div className="grid size-8 place-items-center rounded-full bg-brand/20 text-sm font-semibold text-brand">
              {user.name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-white">{user.name}</div>
              <div className="truncate text-xs text-slate-400">{user.email}</div>
            </div>
            <button onClick={logout} title={t('Log out')} className="text-slate-400 hover:text-white"><LogOut className="size-4" /></button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-navy">
            <div className="flex items-center justify-between px-5 py-5">
              <Brand />
              <button onClick={() => setDrawer(false)} className="text-slate-400"><X className="size-5" /></button>
            </div>
            <NavList unread={unread} onNavigate={() => setDrawer(false)} />
            <div className="border-t border-white/10 px-5 pt-3"><LangSwitch /></div>
            <button onClick={logout} className="flex items-center gap-2 px-5 py-4 text-sm text-slate-300">
              <LogOut className="size-4" /> {t('Log out')}
            </button>
          </aside>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur lg:px-8">
        <button onClick={() => setDrawer(true)} className="-ml-1 grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden">
          <Menu className="size-5" />
        </button>
        <div className="text-sm font-semibold text-slate-900 lg:hidden">{current ? t(current.label) : 'ServiceHub'}</div>
        <div className="hidden text-sm text-slate-500 lg:block">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setQuick((q) => !q)}
              className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600"
            >
              <Plus className="size-4" /> <span className="hidden sm:inline">{t('New work')}</span>
            </button>
            {quick && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                {[
                  ['New work', () => { setQuick(false); setNewWork(true) }],
                  ['Record a payment', () => nav('/dues')],
                  ['Add client', () => nav('/clients?new=1')],
                  ['Log work', () => nav('/work-history?new=1')],
                ].map(([l, go]) => (
                  <button key={l} onClick={go} className="block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                    {t(l)}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => nav('/notifications')} className="relative grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" title={t('Notifications')}>
            <Bell className="size-5" />
            {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-red-500 ring-2 ring-white" />}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 pb-24 pt-5 lg:px-8 lg:pb-10 lg:pt-7">
        <Outlet />
      </main>

      {/* Mobile bottom bar */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white lg:hidden">
        {NAV.filter((n) => BOTTOM.includes(n.to)).map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('flex flex-col items-center gap-0.5 py-2 text-[11px]', isActive ? 'text-brand-600' : 'text-slate-500')}>
            <Icon className="size-5" />
            {t(label).split(' ')[0]}
          </NavLink>
        ))}
        <button onClick={() => setDrawer(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-slate-500">
          <Menu className="size-5" /> {t('More')}
        </button>
      </nav>

      <NewWorkModal open={newWork} onClose={() => setNewWork(false)} onSaved={(sub) => nav(`/clients/${sub.client_id}`)} />
    </div>
  )
}
