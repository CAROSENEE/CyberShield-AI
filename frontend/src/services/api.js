const BASE = import.meta.env.VITE_API_URL || ''
const KEY = 'cs_token'

let unauthorizedHandler = () => {}
export const onUnauthorized = (fn) => { unauthorizedHandler = fn }
export const getToken = () => { try { return localStorage.getItem(KEY) } catch { return null } }
export const setToken = (t) => { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY) } catch { /* storage unavailable */ } }

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status }
}

async function request(path, { method = 'GET', body, raw = false, auth = true } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`
  let res
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined })
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0)
  }
  if (res.status === 401 && auth && token) unauthorizedHandler()
  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    try { const d = await res.json(); if (d.detail) msg = typeof d.detail === 'string' ? d.detail : JSON.stringify(d.detail) } catch { /* non-JSON */ }
    throw new ApiError(msg, res.status)
  }
  if (res.status === 204) return null
  return raw ? res.blob() : res.json()
}

export const api = {
  register: (b) => request('/auth/register', { method: 'POST', body: b, auth: false }),
  login: (b) => request('/auth/login', { method: 'POST', body: b, auth: false }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
  engine: () => request('/scans/engine'),
  scan: (url) => request('/scans', { method: 'POST', body: { url } }),
  scans: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString()
    return request(`/scans${q ? `?${q}` : ''}`)
  },
  scanById: (id) => request(`/scans/${id}`),
  deleteScan: (id) => request(`/scans/${id}`, { method: 'DELETE' }),
  clearScans: () => request('/scans', { method: 'DELETE' }),
  reportBlob: (id) => request(`/scans/${id}/report`, { raw: true }),
  summary: () => request('/dashboard/summary'),
  adminStats: () => request('/admin/stats'),
  adminUsers: () => request('/admin/users'),
  adminActivity: () => request('/admin/activity?limit=30'),
  setUserActive: (id, active) => request(`/admin/users/${id}/active?active=${active}`, { method: 'PATCH' }),
}

export async function downloadReport(id) {
  const blob = await api.reportBlob(id)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `cybershield-report-${id}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
