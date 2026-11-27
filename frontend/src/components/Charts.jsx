import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from 'recharts'
import { CLASS_STYLE, formatDay } from '../services/format'

const tip = {
  contentStyle: { background: '#0B121A', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, color: '#E6EDF3', fontSize: 12 },
  itemStyle: { color: '#E6EDF3' },
  cursor: { fill: 'rgba(255,255,255,0.04)' },
}
const axis = { stroke: '#8A98A8', fontSize: 11, tickLine: false, axisLine: false }

export function ThreatDistribution({ byClass }) {
  const data = Object.entries(byClass).map(([name, value]) => ({ name, value }))
  if (!data.some((d) => d.value)) return <p className="py-16 text-center text-sm text-muted">No scans yet.</p>
  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} stroke="none">
          {data.map((d) => <Cell key={d.name} fill={CLASS_STYLE[d.name].hex} />)}
        </Pie>
        <Tooltip {...tip} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: '#8A98A8' }} />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function ScanHistoryChart({ daily }) {
  const data = daily.map((d) => ({ ...d, label: formatDay(d.date) }))
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
        <XAxis dataKey="label" {...axis} interval="preserveStartEnd" />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip {...tip} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: '#8A98A8' }} />
        {['Legitimate', 'Suspicious', 'Phishing'].map((k) => (
          <Area key={k} type="monotone" dataKey={k} stackId="1" stroke={CLASS_STYLE[k].hex} fill={CLASS_STYLE[k].hex} fillOpacity={0.25} />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function RiskOverview({ buckets }) {
  const colors = ['#59FFB4', '#59FFB4', '#FFB84D', '#FF5C7A', '#FF5C7A']
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={buckets} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
        <XAxis dataKey="range" {...axis} />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip {...tip} formatter={(v) => [v, 'Scans']} labelFormatter={(l) => `Risk score ${l}`} />
        <Bar dataKey="count" radius={[6, 6, 0, 0]}>{buckets.map((b, i) => <Cell key={b.range} fill={colors[i]} />)}</Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function TopIndicators({ items }) {
  if (!items.length) return <p className="py-10 text-center text-sm text-muted">No indicators recorded yet.</p>
  return (
    <ResponsiveContainer width="100%" height={Math.max(200, items.length * 46)}>
      <BarChart data={items} layout="vertical" margin={{ left: 8, right: 16 }}>
        <XAxis type="number" allowDecimals={false} {...axis} />
        <YAxis type="category" dataKey="message" width={230} {...axis} tickFormatter={(m) => (m.length > 36 ? m.slice(0, 35) + '…' : m)} />
        <Tooltip {...tip} formatter={(v) => [v, 'Scans']} />
        <Bar dataKey="count" fill="#5CE1E6" radius={[0, 6, 6, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
