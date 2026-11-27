import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Trash2 } from 'lucide-react'
import Card from '../components/Card'
import ClassBadge from '../components/ClassBadge'
import PageHeader from '../components/PageHeader'
import { Empty, ErrorBox, Spinner } from '../components/States'
import { useAsync, useDebounced } from '../hooks/useAsync'
import { api } from '../services/api'
import { formatDate, truncate } from '../services/format'

const PAGE = 15

export default function History() {
  const [search, setSearch] = useState('')
  const [cls, setCls] = useState('')
  const [page, setPage] = useState(0)
  const [actionError, setActionError] = useState('')
  const q = useDebounced(search)
  const { data, error, loading, reload } = useAsync(
    () => api.scans({ search: q.trim(), classification: cls, skip: page * PAGE, limit: PAGE }), [q, cls, page])

  const remove = async (s) => {
    if (!window.confirm(`Delete the scan for ${truncate(s.url, 60)}?`)) return
    setActionError('')
    try { await api.deleteScan(s.id); reload() } catch (e) { setActionError(e.message) }
  }
  const clearAll = async () => {
    if (!window.confirm('Delete your entire scan history? This cannot be undone.')) return
    setActionError('')
    try { await api.clearScans(); setPage(0); reload() } catch (e) { setActionError(e.message) }
  }

  const total = data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE))

  return (
    <>
      <PageHeader title="Scan history" subtitle="Every URL you have analysed, newest first.">
        <button className="btn-danger" onClick={clearAll} disabled={!total && !q && !cls}><Trash2 className="h-4 w-4" /> Clear history</button>
      </PageHeader>
      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input aria-label="Search scans" className="input pl-9" placeholder="Search by URL or domain" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }} />
          </div>
          <select aria-label="Filter by classification" className="input sm:w-52" value={cls} onChange={(e) => { setCls(e.target.value); setPage(0) }}>
            <option value="">All classifications</option>
            <option>Legitimate</option><option>Suspicious</option><option>Phishing</option>
          </select>
        </div>
        <ErrorBox message={error || actionError} onRetry={error ? reload : undefined} />
        {loading && !data && <Spinner />}
        {data && data.items.length === 0 && <Empty title={q || cls ? 'No scans match your filters' : 'No scans yet'}>{q || cls ? 'Try a different search or filter.' : <>Go to the <Link to="/scanner" className="text-cyan2">URL scanner</Link> to analyse your first link.</>}</Empty>}
        {data && data.items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead><tr className="border-b border-white/10"><th className="th">URL</th><th className="th">Risk</th><th className="th">Result</th><th className="th">Scanned</th><th className="th"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className="divide-y divide-white/5">
                {data.items.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.03]">
                    <td className="td max-w-[320px]"><Link to={`/history/${s.id}`} className="block truncate font-mono text-white hover:text-neon" title={s.url}>{truncate(s.url, 54)}</Link></td>
                    <td className="td font-mono">{s.risk_score}</td>
                    <td className="td"><ClassBadge value={s.classification} /></td>
                    <td className="td whitespace-nowrap text-muted">{formatDate(s.created_at)}</td>
                    <td className="td text-right"><button onClick={() => remove(s)} aria-label={`Delete scan ${s.id}`} className="rounded-lg p-2 text-muted hover:bg-danger/10 hover:text-danger"><Trash2 className="h-4 w-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {total > PAGE && (
          <div className="mt-4 flex items-center justify-between text-sm text-muted">
            <span>{total} scans</span>
            <div className="flex items-center gap-2">
              <button className="btn-ghost px-3 py-1.5" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page + 1} of {pages}</span>
              <button className="btn-ghost px-3 py-1.5" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </Card>
    </>
  )
}
