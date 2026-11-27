import { CLASS_STYLE } from '../services/format'

export default function RiskGauge({ score, classification, size = 168 }) {
  const color = (CLASS_STYLE[classification] || CLASS_STYLE.Suspicious).hex
  const r = 52
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, score)) / 100
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`Risk score ${score} out of 100, ${classification}`}>
      <svg viewBox="0 0 128 128" width={size} height={size} className="-rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
        <circle cx="64" cy="64" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset 0.6s ease' }} />
      </svg>
      <div className="absolute text-center">
        <div className="font-mono text-4xl font-medium text-white">{score}</div>
        <div className="text-xs text-muted">of 100</div>
      </div>
    </div>
  )
}
