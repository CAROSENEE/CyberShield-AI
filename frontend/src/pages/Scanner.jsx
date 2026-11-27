import { useState } from 'react'
import { ScanSearch } from 'lucide-react'
import Card from '../components/Card'
import EngineBanner from '../components/EngineBanner'
import PageHeader from '../components/PageHeader'
import ScanResult from '../components/ScanResult'
import { ErrorBox } from '../components/States'
import { api } from '../services/api'

export function clientUrlProblem(raw) {
  const url = raw.trim()
  if (!url) return 'Enter a URL to analyse.'
  if (url.length > 2048) return 'URL is longer than 2048 characters.'
  if (/\s/.test(url)) return 'URL must not contain spaces.'
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(url) && !/^https?:\/\//i.test(url)) return 'Only http and https URLs can be analysed.'
  return ''
}

export default function Scanner() {
  const [url, setUrl] = useState('')
  const [problem, setProblem] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  const submit = async (e) => {
    e.preventDefault()
    const p = clientUrlProblem(url)
    setProblem(p); setError('')
    if (p) return
    setBusy(true)
    try { setResult(await api.scan(url.trim())) } catch (err) { setError(err.message); setResult(null) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="URL scanner" subtitle="Paste a link to check it. The address is analysed as text only; it is never opened or contacted." />
      <div className="space-y-5">
        <EngineBanner />
        <Card>
          <form onSubmit={submit} className="space-y-3" noValidate>
            <label htmlFor="url" className="label">URL to analyse</label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input id="url" className="input font-mono" placeholder="https://example.com/login" value={url} autoComplete="off" spellCheck="false"
                aria-invalid={!!problem} aria-describedby={problem ? 'url-err' : undefined} onChange={(e) => setUrl(e.target.value)} />
              <button className="btn-primary shrink-0" disabled={busy}><ScanSearch className="h-4 w-4" /> {busy ? 'Analysing…' : 'Analyse URL'}</button>
            </div>
            {problem && <p id="url-err" className="text-sm text-danger">{problem}</p>}
          </form>
        </Card>
        <ErrorBox message={error} />
        {result && <ScanResult scan={result} showDetailsLink />}
      </div>
    </>
  )
}
