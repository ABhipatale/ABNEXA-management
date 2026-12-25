import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Bell, Briefcase, ChevronDown, LogOut, Menu as MenuIcon, Plus, Search } from 'lucide-react'
import { useAuth } from '../auth'
import { useActions } from '../lib/actions'
import { useFetch } from '../lib/hooks'
import { NAV } from '../lib/nav'
import { getLang, setLang, t as tr } from '../lib/i18n'
import { Button, Drawer, IconButton, cx } from './ui'
import { MenuList } from './layers'

const BOTTOM = ['/', '/money', '/dues']

const Brand = () => (
  <div className="flex items-center gap-2.5">
    <div className="grid size-8 place-items-center rounded-lg bg-brand text-white"><Briefcase className="size-4" /></div>
    <span className="text-[15px] font-semibold text-slate-900">Abnexa</span>
  </div>
)

function NavList({ onNavigate, unread }) {
  const link = ({ to, label, icon: Icon, end }) => (
    <NavLink key={to} to={to} end={end} onClick={onNavigate}
      className={({ isActive }) => cx('flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition',
        isActive ? 'bg-brand-50 text-brand-600' : 'text-slate-700 hover:bg-slate-100 active:bg-slate-200')}>
      <Icon className="size-[18px]" />
      <span className="flex-1">{tr(label)}</span>
      {to === '/notifications' && unread > 0 && <span className="text-xs font-semibold tabular-nums text-brand">{unread}</span>}
    </NavLink>
  )
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-3">
      <div className="space-y-0.5">{NAV.filter((n) => !n.group).map(link)}</div>
      <div className="mt-3 space-y-0.5 border-t border-slate-200 pt-3">{NAV.filter((n) => n.group).map(link)}</div>
    </nav>
  )
}

function Account() {
  const { user, logout } = useAuth()
  return (
    <div className="flex items-center gap-1 border-t border-slate-200 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-slate-900">{user.name}</div>
        <div className="truncate text-xs text-slate-500">{user.email}</div>
      </div>
      <Button size="sm" variant="ghost" className="min-w-0 px-2" lang={getLang() === 'mr' ? 'en' : 'mr'} title={getLang() === 'mr' ? 'Use the app in English' : 'ॲप मराठीत वापरा'}
        onClick={() => setLang(getLang() === 'mr' ? 'en' : 'mr')}>{getLang() === 'mr' ? 'English' : 'मराठी'}</Button>
      <IconButton icon={LogOut} title="Sign out" onClick={logout} />
    </div>
  )
}

/** The Add button: every kind of entry, from any page. */
function AddMenu({ children }) {
  const { open } = useActions()
  const [rect, setRect] = useState(null)
  const items = [
    ['Receive payment', 'receive'], ['Add expense', 'expense'], ['Add udhari', 'udhari'], ['New work', 'newWork'],
    ['Bill a client once', 'bill'], ['Add client', 'client'], ['Add other income', 'income'], ['Log work', 'work'],
  ].map(([label, name]) => ({ label, onClick: () => open(name) }))
  return (
    <>
      {children((e) => setRect(e.currentTarget.getBoundingClientRect()))}
      {rect && <MenuList rect={rect} items={items} onClose={() => setRect(null)} />}
    </>
  )
}

export default function Layout() {
  const { open } = useActions()
  const [drawer, setDrawer] = useState(false)
  const loc = useLocation()
  const { data } = useFetch('/notifications')
  const unread = data?.unread || 0

  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])

  const current = NAV.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)))

  return (
    <div className="min-h-full lg:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="px-5 pb-2 pt-5"><Brand /></div>
        <NavList unread={unread} />
        <Account />
      </aside>

      {drawer && (
        <Drawer title={tr('Menu')} onClose={() => setDrawer(false)}>
          <div className="flex min-h-full flex-col">
            <NavList unread={unread} onNavigate={() => setDrawer(false)} />
            <Account />
          </div>
        </Drawer>
      )}

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="flex h-14 items-center gap-2 px-4 lg:px-8">
          <div className="text-base font-semibold text-slate-900 lg:hidden">{current ? tr(current.label) : 'Abnexa'}</div>
          <button type="button" onClick={() => open('search')}
            className="hidden h-10 w-full max-w-md items-center gap-2.5 rounded-lg border border-slate-300 bg-white px-3 text-left text-sm text-slate-500 transition hover:border-slate-400 hover:bg-slate-50 lg:flex">
            <Search className="size-4" /><span className="flex-1">{tr('Search clients, bills, udhari…')}</span><kbd className="font-sans text-xs text-slate-400">{/Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K'}</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <IconButton className="lg:hidden" icon={Search} title="Search" onClick={() => open('search')} />
            <NavLink to="/notifications" aria-label={unread ? tr('Notifications, {n} unread', { n: unread }) : tr('Notifications')} title={tr('Notifications')} className="relative grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900">
              <Bell className="size-[18px]" />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-red-600 ring-2 ring-white" />}
            </NavLink>
            <AddMenu>{(show) => <Button variant="secondary" iconEnd={ChevronDown} className="ml-2 max-lg:hidden" aria-haspopup="menu" onClick={show}>Add</Button>}</AddMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 lg:px-8 lg:pb-12 lg:pt-7">
        <Outlet />
      </main>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white lg:hidden">
        {NAV.filter((n) => BOTTOM.includes(n.to)).slice(0, 2).map((n) => <BottomLink key={n.to} {...n} />)}
        <AddMenu>{(show) => (
          <button type="button" onClick={show} aria-haspopup="menu" className="flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-brand">
            <span className="grid h-7 w-11 place-items-center rounded-lg bg-brand text-white"><Plus className="size-5" /></span>{tr('Add')}
          </button>
        )}</AddMenu>
        <BottomLink {...NAV.find((n) => n.to === '/dues')} />
        <button type="button" onClick={() => setDrawer(true)} className="flex h-14 flex-col items-center justify-center gap-1 text-[11px] text-slate-600 active:bg-slate-100"><MenuIcon className="size-5" />{tr('More')}</button>
      </nav>
    </div>
  )
}

const BottomLink = ({ to, label, icon: Icon, end }) => (
  <NavLink to={to} end={end} className={({ isActive }) => cx('flex h-14 flex-col items-center justify-center gap-1 text-[11px] active:bg-slate-100', isActive ? 'font-semibold text-brand' : 'text-slate-600')}>
    <Icon className="size-5" />{tr(label)}
  </NavLink>
)
