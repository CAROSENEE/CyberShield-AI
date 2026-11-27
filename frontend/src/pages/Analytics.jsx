import Card from '../components/Card'
import { RiskOverview, ScanHistoryChart, ThreatDistribution, TopIndicators } from '../components/Charts'
import PageHeader from '../components/PageHeader'
import { ErrorBox, Spinner } from '../components/States'
import { useAsync } from '../hooks/useAsync'
import { api } from '../services/api'
import { formatDate } from '../services/format'

const pct = (n) => (n == null ? 'n/a' : `${(n * 100).toFixed(1)}%`)

export default function Analytics() {
  const sum = useAsync(() => api.summary(), [])
  const eng = useAsync(() => api.engine(), [])
  const m = eng.data?.metrics_on_holdout

  return (
    <>
      <PageHeader title="Analytics" subtitle="Patterns across your scans and the status of the detection engine." />
      <ErrorBox message={sum.error} onRetry={sum.reload} />
      {sum.loading && <Spinner />}
      {sum.data && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-3">
            <Card title="Threat distribution"><ThreatDistribution byClass={sum.data.by_class} /></Card>
            <Card title="Risk score spread"><RiskOverview buckets={sum.data.risk_buckets} /></Card>
            <Card title="Detection engine">
              {eng.data?.mode === 'ml' ? (
                <div className="space-y-3 text-sm">
                  <p className="text-slate-300">Random Forest model, trained {formatDate(eng.data.trained_at)} on {eng.data.n_samples?.toLocaleString()} URLs.</p>
                  {m && (
                    <dl className="grid grid-cols-2 gap-2">
                      {[['Accuracy', m.accuracy], ['Precision', m.precision], ['Recall', m.recall], ['F1 score', m.f1]].map(([k, v]) => (
                        <div key={k} className="rounded-lg bg-white/[0.03] px-3 py-2"><dt className="text-xs text-muted">{k}</dt><dd className="font-mono text-white">{pct(v)}</dd></div>
                      ))}
                    </dl>
                  )}
                  <p className="text-xs text-muted">Measured on a held-out split of the training dataset only. Real-world accuracy may be lower. Probabilities are not calibrated.</p>
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-slate-300">{eng.data?.message || 'Loading engine status…'} No accuracy figures are shown because no model has been evaluated.</p>
              )}
            </Card>
          </div>
          <Card title="Scans per day, last 14 days"><ScanHistoryChart daily={sum.data.daily} /></Card>
          <Card title="Most common warning signs"><TopIndicators items={sum.data.top_reasons} /></Card>
        </div>
      )}
    </>
  )
}
