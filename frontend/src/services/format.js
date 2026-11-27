export const CLASS_STYLE = {
  Legitimate: { text: 'text-neon', bg: 'bg-neon/10', border: 'border-neon/30', hex: '#59FFB4' },
  Suspicious: { text: 'text-warn', bg: 'bg-warn/10', border: 'border-warn/30', hex: '#FFB84D' },
  Phishing: { text: 'text-danger', bg: 'bg-danger/10', border: 'border-danger/30', hex: '#FF5C7A' },
}

export function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export function formatDay(isoDate) {
  return new Date(isoDate + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function truncate(s, n = 60) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

export function percent(x) {
  return `${Math.round(x * 100)}%`
}

export function validEmail(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
}

export function passwordProblem(p) {
  if (p.length < 8) return 'Use at least 8 characters.'
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Include at least one letter and one number.'
  return ''
}
