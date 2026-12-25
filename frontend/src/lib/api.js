// API address: /config.js (editable after deploy) > build-time VITE_API_URL > same-domain /api
const BASE = (window.ABNEXA_API_URL || import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
const TOKEN_KEY = 'abnexa_token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

async function request(method, path, body, isForm = false) {
  const headers = { Accept: 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body && !isForm) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined })
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection.', 0)
  }

  // Tell every list on screen to refresh, whichever form made the change.
  if (res.ok && method !== 'GET' && !path.startsWith('/auth')) window.dispatchEvent(new Event('abnexa:changed'))

  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 401 && token) {
      setToken(null)
      window.dispatchEvent(new Event('abnexa:logout'))
    }
    throw new ApiError(data.message || 'Something went wrong.', res.status, data.errors || {})
  }
  return data
}

const qs = (params) => {
  const p = new URLSearchParams()
  Object.entries(params || {}).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && p.append(k, v))
  const s = p.toString()
  return s ? `?${s}` : ''
}

export const api = {
  get: (path, params) => request('GET', path + qs(params)),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  del: (path) => request('DELETE', path),
  upload: (path, formData) => request('POST', path, formData, true),
}
