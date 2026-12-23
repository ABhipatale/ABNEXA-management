import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3, Bell, Briefcase, CalendarClock, CreditCard, LayoutDashboard, LogOut, Menu, Package,
  Plus, Repeat, Settings as SettingsIcon, Users, Wallet, Wrench, X,
} from 'lucide-react'
import { useAuth } from '../auth'
import { api } from '../lib/api'
import { cx } from './ui'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/dues', label: 'Dues', icon: Wallet },
  { to: '/services', label: 'Products & Services', icon: Package },
  { to: '/subscriptions', label: 'Subscriptions', icon: Repeat },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/renewals', label: 'Renewals', icon: CalendarClock },
  { to: '/work-history', label: 'Work History', icon: Wrench },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
]
const BOTTOM = ['/', '/clients', '/dues', '/payments']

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
      {NAV.map(({ to, label, icon: Icon, end }) => (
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
              <span className="flex-1">{label}</span>
              {to === '/notifications' && unread > 0 && (
                <span className="rounded-full bg-brand px-1.5 text-[11px] font-semibold text-navy">{unread}</span>
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const [drawer, setDrawer] = useState(false)
  const [unread, setUnread] = useState(0)
  const [quick, setQuick] = useState(false)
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
        <NavList unread={unread} />
        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <div className="grid size-8 place-items-center rounded-full bg-brand/20 text-sm font-semibold text-brand">
              {user.name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-white">{user.name}</div>
              <div className="truncate text-xs text-slate-400">{user.email}</div>
            </div>
            <button onClick={logout} title="Sign out" className="text-slate-400 hover:text-white"><LogOut className="size-4" /></button>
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
            <button onClick={logout} className="flex items-center gap-2 border-t border-white/10 px-5 py-4 text-sm text-slate-300">
              <LogOut className="size-4" /> Sign out
            </button>
          </aside>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur lg:px-8">
        <button onClick={() => setDrawer(true)} className="-ml-1 grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden">
          <Menu className="size-5" />
        </button>
        <div className="text-sm font-semibold text-slate-900 lg:hidden">{current?.label || 'ServiceHub'}</div>
        <div className="hidden text-sm text-slate-500 lg:block">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setQuick((q) => !q)}
              className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600"
            >
              <Plus className="size-4" /> <span className="hidden sm:inline">Quick add</span>
            </button>
            {quick && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                {[
                  ['New client', '/clients?new=1'],
                  ['New subscription', '/subscriptions?new=1'],
                  ['Log work', '/work-history?new=1'],
                  ['Record a payment', '/payments?status=open'],
                ].map(([t, to]) => (
                  <button key={t} onClick={() => nav(to)} className="block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => nav('/notifications')} className="relative grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" title="Notifications">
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
            {label.split(' ')[0]}
          </NavLink>
        ))}
        <button onClick={() => setDrawer(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-slate-500">
          <Menu className="size-5" /> More
        </button>
      </nav>
    </div>
  )
}
