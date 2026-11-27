import { CLASS_STYLE } from '../services/format'

export default function ClassBadge({ value }) {
  const s = CLASS_STYLE[value] || CLASS_STYLE.Suspicious
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${s.text} ${s.bg} ${s.border}`}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.hex }} aria-hidden="true" />
      {value}
    </span>
  )
}
