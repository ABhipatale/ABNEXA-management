import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'

/** GET a resource; refetches when path/params change. */
export function useFetch(path, params) {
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
  }, [load])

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
