import { BarChart3, Bell, BookUser, CalendarClock, CreditCard, Globe, House, IndianRupee, Package, Repeat, Settings, Users, Wallet, Wrench } from 'lucide-react'

export const NAV = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/money', label: 'Money', icon: IndianRupee },
  { to: '/dues', label: 'Dues', icon: Wallet },
  { to: '/udhari', label: 'Udhari', icon: BookUser },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/subscriptions', label: 'Client services', icon: Repeat, group: 'more' },
  { to: '/payments', label: 'All payments', icon: CreditCard, group: 'more' },
  { to: '/renewals', label: 'Renewals', icon: CalendarClock, group: 'more' },
  { to: '/hosting', label: 'Hosting and domains', icon: Globe, group: 'more' },
  { to: '/work-history', label: 'Work history', icon: Wrench, group: 'more' },
  { to: '/services', label: 'Price list', icon: Package, group: 'more' },
  { to: '/notifications', label: 'Notifications', icon: Bell, group: 'more' },
  { to: '/settings', label: 'Settings', icon: Settings, group: 'more' },
]
