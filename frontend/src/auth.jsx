import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, getToken, setToken } from './lib/api'

const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(!getToken())

  useEffect(() => {
    if (getToken()) {
      api.get('/auth/me').then(setUser).catch(() => { /* a 401 already signs out; a lost connection should not */ }).finally(() => setReady(true))
    }
    const out = () => setUser(null)
    window.addEventListener('abnexa:logout', out)
    return () => window.removeEventListener('abnexa:logout', out)
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    setToken(res.token)
    setUser(res.user)
  }, [])

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout') } catch { /* token may already be invalid */ }
    setToken(null)
    setUser(null)
  }, [])

  return <AuthCtx.Provider value={{ user, setUser, ready, login, logout }}>{children}</AuthCtx.Provider>
}
