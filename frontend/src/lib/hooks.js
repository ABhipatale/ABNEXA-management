import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'

/**
 * GET a resource; refetches when path/params change, and whenever anything in the app is saved.
 * Pass { live: false } where a refresh would overwrite what the user is typing.
 */
export function useFetch(path, params, { live = true } = {}) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const key = path + JSON.stringify(params || {})
  const seq = useRef(0)

  const load = useCallback(async () => {
    if (!path) return
    const id = ++seq.current
    setLoading(true)
    try {
      const res = await api.get(path, params)
      if (id === seq.current) {
        setData(res)
        setError(null)
      }
    } catch (e) {
      if (id === seq.current) setError(e)
    } finally {
      if (id === seq.current) setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => {
    load()
    if (!live) return
    window.addEventListener('abnexa:changed', load)
    return () => window.removeEventListener('abnexa:changed', load)
  }, [load, live])

  return { data, loading, error, reload: load, setData }
}

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

/** Small controlled-form helper that also holds server validation errors. */
export function useForm(initial) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const set = (name, value) => setValues((v) => ({ ...v, [name]: value }))
  const bind = (name) => ({
    value: values[name] ?? '',
    onChange: (e) => set(name, e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e),
    error: errors[name]?.[0] ?? errors[name],
  })
  return { values, set, bind, errors, setErrors, reset: (v) => { setValues(v ?? initial); setErrors({}) } }
}

/** Holds a form's busy state: runs the request, shows field errors on the form and other errors as a toast. */
export function useSubmit(form, toast) {
  const [busy, setBusy] = useState(false)
  const run = async (fn, okMsg, onDone) => {
    setBusy(true)
    form.setErrors({})
    try {
      const res = await fn()
      if (okMsg) toast(okMsg)
      onDone?.(res)
    } catch (e) {
      form.setErrors(e.errors || {})
      if (!Object.keys(e.errors || {}).length) toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }
  return [busy, run]
}
