import { Cpu, FlaskConical } from 'lucide-react'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'

export default function EngineBanner() {
  const { data } = useAsync(() => api.engine(), [])
  if (!data) return null
  if (data.mode === 'ml') {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-cyan2/30 bg-cyan2/10 px-4 py-2.5 text-sm text-cyan2">
        <Cpu className="h-4 w-4" /> Random Forest model active{data.n_samples ? ` (trained on ${data.n_samples.toLocaleString()} URLs)` : ''}.
      </div>
    )
  }
  return (
    <div className="flex items-start gap-2 rounded-xl border border-warn/30 bg-warn/10 px-4 py-2.5 text-sm text-warn">
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
      <span>Heuristic mode: no trained model is installed, so scores come from fixed rules, not machine learning. Train a model to enable ML (see the README).</span>
    </div>
  )
}
