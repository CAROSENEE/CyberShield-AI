import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import ScanResult from '../components/ScanResult'
import { ErrorBox, Spinner } from '../components/States'
import { useAsync } from '../hooks/useAsync'
import { api } from '../services/api'

export default function ScanDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [actionError, setActionError] = useState('')
  const { data, error, loading, reload } = useAsync(() => api.scanById(id), [id])

  const remove = async () => {
    if (!window.confirm('Delete this scan permanently?')) return
    try { await api.deleteScan(id); navigate('/history') } catch (e) { setActionError(e.message) }
  }

  return (
    <>
      <Link to="/history" className="mb-4 inline-flex items-center gap-1.5 text-sm text-cyan2"><ArrowLeft className="h-4 w-4" /> Back to history</Link>
      <PageHeader title={`Scan #${id}`} subtitle="Full analysis for this URL." />
      <ErrorBox message={error || actionError} onRetry={error ? reload : undefined} />
      {loading && <Spinner />}
      {data && <ScanResult scan={data} onDelete={remove} />}
    </>
  )
}
