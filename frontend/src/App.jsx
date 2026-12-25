import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import ActionsProvider from './components/Actions'
import Layout from './components/Layout'
import { Spinner } from './components/ui'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Clients from './pages/Clients'
import Dues from './pages/Dues'
import Money from './pages/Money'
import Udhari from './pages/Udhari'
import ClientProfile from './pages/ClientProfile'
import Services from './pages/Services'
import Subscriptions from './pages/Subscriptions'
import Payments from './pages/Payments'
import Renewals from './pages/Renewals'
import Hosting from './pages/Hosting'
import WorkHistory from './pages/WorkHistory'
import Notifications from './pages/Notifications'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

export default function App() {
  const { user, ready } = useAuth()
  if (!ready) return <Spinner className="h-screen" />
  if (!user) return <Login />

  return (
    <ActionsProvider>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/:id" element={<ClientProfile />} />
        <Route path="money" element={<Money />} />
        <Route path="udhari" element={<Udhari />} />
        <Route path="dues" element={<Dues />} />
        <Route path="services" element={<Services />} />
        <Route path="subscriptions" element={<Subscriptions />} />
        <Route path="payments" element={<Payments />} />
        <Route path="renewals" element={<Renewals />} />
        <Route path="hosting" element={<Hosting />} />
        <Route path="work-history" element={<WorkHistory />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </ActionsProvider>
  )
}
