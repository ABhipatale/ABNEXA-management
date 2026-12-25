import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { AuthProvider } from './auth'
import { ToastProvider } from './components/ui'
import { getLang } from './lib/i18n'

/** Re-mounts the app when the language changes, so every t('…') re-renders in the new language. */
function LangRoot({ children }) {
  const [lang, setLang] = useState(getLang())
  useEffect(() => {
    const on = () => setLang(getLang())
    window.addEventListener('abnexa:lang', on)
    return () => window.removeEventListener('abnexa:lang', on)
  }, [])
  useEffect(() => { document.documentElement.lang = lang === 'mr' ? 'mr' : 'en' }, [lang])
  return <div key={lang} className="contents">{children}</div>
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <LangRoot><App /></LangRoot>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
