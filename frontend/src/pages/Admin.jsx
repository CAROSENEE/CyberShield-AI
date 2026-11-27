import { useState } from 'react'
import { Activity, ShieldAlert, ShieldCheck, ShieldQuestion, Users } from 'lucide-react'
import Card from '../components/Card'
import ClassBadge from '../components/ClassBadge'
import { ScanHistoryChart, ThreatDistribution } from '../components/Charts'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { ErrorBox, Spinner } from '../components/States'
import { useAuth } from '../context/AuthContext'
import { useAsync } from '../hooks/useAsync'
import { api } from '../services/api'
import { formatDate, truncate } from '../services/format'

export default function Admin() {
  const { user: me } = useAuth()
  const stats = useAsync(() => api.adminStats(), [])
  const users = useAsync(() => api.adminUsers(), [])
  const activity = useAsync(() => api.adminActivity(), [])
  const [actionError, setActionError] = useState('')

  const toggle = async (u) => {
    setActionError('')
    try { await api.setUserActive(u.id, !u.is_active); users.reload(); activity.reload(); stats.reload() } catch (e) { setActionError(e.message) }
  }
  const s = stats.data

  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Platform-wide usage, users and detection statistics." />
      <ErrorBox message={stats.error || users.error || activity.error || actionError} />
      {stats.loading && <Spinner />}
      {s && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard icon={Users} label={`Users (${s.active_users} active)`} value={s.total_users} tone="text-cyan2" />
            <StatCard icon={Activity} label="Total scans" value={s.total} tone="text-white" />
            <StatCard icon={ShieldAlert} label="Phishing" value={s.by_class.Phishing} tone="text-danger" />
            <StatCard icon={ShieldQuestion} label="Suspicious" value={s.by_class.Suspicious} tone="text-warn" />
            <StatCard icon={ShieldCheck} label="Legitimate" value={s.by_class.Legitimate} tone="text-neon" />
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card title="Detection statistics"><ThreatDistribution byClass={s.by_class} /></Card>
            <Card title="Platform scans, last 14 days" className="lg:col-span-2"><ScanHistoryChart daily={s.daily} /></Card>
          </div>
          <div className="grid gap-5 lg:grid-cols-5">
            <Card title="Registered users" className="lg:col-span-3">
              {users.loading ? <Spinner /> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px]">
                    <thead><tr className="border-b border-white/10"><th className="th">User</th><th className="th">Scans</th><th className="th">Joined</th><th className="th">Status</th></tr></thead>
                    <tbody className="divide-y divide-white/5">
                      {(users.data || []).map((u) => (
                        <tr key={u.id}>
                          <td className="td"><div className="font-semibold text-white">{u.username}{u.is_admin && <span className="ml-2 rounded bg-cyan2/15 px-1.5 py-0.5 text-xs text-cyan2">admin</span>}</div><div className="text-xs text-muted">{u.email}</div></td>
                          <td className="td font-mono">{u.scan_count}</td>
                          <td className="td whitespace-nowrap text-muted">{formatDate(u.created_at)}</td>
                          <td className="td">
                            <button disabled={u.id === me.id} onClick={() => toggle(u)} aria-pressed={u.is_active}
                              className={`rounded-full border px-3 py-1 text-xs font-semibold disabled:opacity-40 ${u.is_active ? 'border-neon/30 bg-neon/10 text-neon' : 'border-danger/30 bg-danger/10 text-danger'}`}>
                              {u.is_active ? 'Active' : 'Disabled'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
            <Card title="Recent platform activity" className="lg:col-span-2">
              {activity.loading ? <Spinner /> : (
                <ul className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                  {(activity.data || []).map((a) => (
                    <li key={a.id} className="text-sm">
                      <span className="font-semibold text-white">{a.username || 'system'}</span> <span className="text-slate-400">{a.action.replace(/_/g, ' ')}</span>
                      {a.detail && <div className="truncate text-xs text-muted">{truncate(a.detail, 70)}</div>}
                      <div className="text-xs text-slate-500">{formatDate(a.created_at)}</div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          <Card title="Latest scans across the platform">
            <ul className="divide-y divide-white/5">
              {s.recent.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="truncate font-mono text-sm text-white">{truncate(r.url, 70)}</span>
                  <span className="flex shrink-0 items-center gap-3"><span className="font-mono text-sm">{r.risk_score}</span><ClassBadge value={r.classification} /></span>
                </li>
              ))}
              {s.recent.length === 0 && <li className="py-6 text-center text-sm text-muted">No scans on the platform yet.</li>}
            </ul>
          </Card>
        </div>
      )}
    </>
  )
}
