import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, ChevronDown, Download, FileText, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react'
import Card from './Card'
import ClassBadge from './ClassBadge'
import Disclaimer from './Disclaimer'
import RiskGauge from './RiskGauge'
import { downloadReport } from '../services/api'
import { formatDate, percent } from '../services/format'

const SEV = { high: 'text-danger', medium: 'text-warn', low: 'text-cyan2', info: 'text-neon' }

export default function ScanResult({ scan, onDelete, showDetailsLink = false }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showAll, setShowAll] = useState(false)
  const Icon = scan.classification === 'Legitimate' ? ShieldCheck : ShieldAlert

  const pdf = async () => {
    setBusy(true); setError('')
    try { await downloadReport(scan.id) } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  const features = Object.entries(scan.features)

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <RiskGauge score={scan.risk_score} classification={scan.classification} />
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <Icon className="h-5 w-5 text-muted" />
              <ClassBadge value={scan.classification} />
              <span className="text-xs text-muted">{formatDate(scan.created_at)}</span>
            </div>
            <p className="break-all font-mono text-sm text-white" data-testid="scan-url">{scan.url}</p>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm text-muted sm:grid-cols-2">
              <div><dt className="inline">Method: </dt><dd className="inline text-slate-200">{scan.detection_mode === 'ml' ? 'Random Forest model' : 'Rule-based heuristic'}</dd></div>
              <div>
                <dt className="inline">Model confidence: </dt>
                <dd className="inline text-slate-200">{scan.confidence != null ? `${percent(scan.confidence)} (uncalibrated)` : 'Not available'}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2 pt-1">
              <button className="btn-primary" onClick={pdf} disabled={busy}><Download className="h-4 w-4" /> {busy ? 'Preparing…' : 'Download PDF report'}</button>
              {showDetailsLink && <Link to={`/history/${scan.id}`} className="btn-ghost"><FileText className="h-4 w-4" /> Full details</Link>}
              {onDelete && <button className="btn-danger" onClick={onDelete}><Trash2 className="h-4 w-4" /> Delete</button>}
            </div>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Why this result">
          <ul className="space-y-2.5">
            {scan.reasons.map((r, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm">
                <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${SEV[r.severity]}`} />
                <span><span className={`font-semibold capitalize ${SEV[r.severity]}`}>{r.severity}</span> <span className="text-slate-300">{r.message}</span></span>
              </li>
            ))}
          </ul>
          {scan.detection_mode === 'ml' && (
            <p className="mt-3 text-xs text-muted">These are rule-based observations about the URL. The model's score comes from learned patterns across all features and may not match them exactly.</p>
          )}
        </Card>
        <Card title="Recommendations">
          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-300 marker:text-neon">
            {scan.recommendations.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </Card>
      </div>

      <Card title="Extracted URL features" action={
        <button className="inline-flex items-center gap-1 text-sm text-cyan2" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
          {showAll ? 'Show fewer' : `Show all ${features.length}`} <ChevronDown className={`h-4 w-4 transition-transform ${showAll ? 'rotate-180' : ''}`} />
        </button>}>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {(showAll ? features : features.slice(0, 8)).map(([k, v]) => (
            <div key={k} className="rounded-lg bg-white/[0.03] px-3 py-2">
              <dt className="truncate text-xs text-muted">{k.replace(/_/g, ' ')}</dt>
              <dd className="font-mono text-sm text-white">{String(v)}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Disclaimer />
    </div>
  )
}
