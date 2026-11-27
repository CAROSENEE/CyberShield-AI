export default function StatCard({ icon: Icon, label, value, tone = 'text-neon' }) {
  return (
    <div className="glass flex items-center gap-4 p-5">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/5 ${tone}`}><Icon className="h-5 w-5" /></span>
      <div className="min-w-0">
        <div className="font-mono text-2xl font-medium text-white">{value}</div>
        <div className="truncate text-sm text-muted">{label}</div>
      </div>
    </div>
  )
}
