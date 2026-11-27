import { Link } from 'react-router-dom'
import { Activity, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react'
import Card from '../components/Card'
import ClassBadge from '../components/ClassBadge'
import { RiskOverview, ScanHistoryChart, ThreatDistribution } from '../components/Charts'
import Disclaimer from '../components/Disclaimer'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { Empty, ErrorBox, Spinner } from '../components/States'
import { useAuth } from '../context/AuthContext'
import { useAsync } from '../hooks/useAsync'
import { api } from '../services/api'
import { formatDate, truncate } from '../services/format'

export default function Dashboard() {
  const { user } = useAuth()
  const { data, error, loading, reload } = useAsync(() => api.summary(), [])

  return (
    <>
      <PageHeader title="Security dashboard" subtitle={`Overview of the URLs ${user.username} has analysed.`}>
        <Link to="/scanner" className="btn-primary">Scan a URL</Link>
      </PageHeader>
      <ErrorBox message={error} onRetry={reload} />
      {loading && <Spinner />}
      {data && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={Activity} label="Total URLs scanned" value={data.total} tone="text-cyan2" />
            <StatCard icon={ShieldAlert} label="Phishing detected" value={data.by_class.Phishing} tone="text-danger" />
            <StatCard icon={ShieldCheck} label="Legitimate" value={data.by_class.Legitimate} tone="text-neon" />
            <StatCard icon={ShieldQuestion} label="Suspicious" value={data.by_class.Suspicious} tone="text-warn" />
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card title="Threat distribution"><ThreatDistribution byClass={data.by_class} /></Card>
            <Card title="Scan history, last 14 days" className="lg:col-span-2"><ScanHistoryChart daily={data.daily} /></Card>
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card title={`Risk overview (average ${data.avg_risk})`}><RiskOverview buckets={data.risk_buckets} /></Card>
            <Card title="Recent scan activity" className="lg:col-span-2" action={<Link to="/history" className="text-sm text-cyan2">View all</Link>}>
              {data.recent.length === 0 ? (
                <Empty title="No scans yet">Scan your first URL to see activity here.</Empty>
              ) : (
                <ul className="divide-y divide-white/5">
                  {data.recent.map((s) => (
                    <li key={s.id}>
                      <Link to={`/history/${s.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-white/[0.03]">
                        <div className="min-w-0">
                          <div className="truncate font-mono text-sm text-white">{truncate(s.url, 56)}</div>
                          <div className="text-xs text-muted">{formatDate(s.created_at)}</div>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-mono text-sm text-slate-300">{s.risk_score}</span>
                          <ClassBadge value={s.classification} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          <Disclaimer />
        </div>
      )}
    </>
  )
}
