import { Link } from 'react-router-dom'
import { BarChart3, FileText, History, ScanSearch } from 'lucide-react'
import Logo from '../components/Logo'
import { useAuth } from '../context/AuthContext'

const PARTS = [
  { text: 'https://', cls: 'text-slate-500', note: 'Protocol', noteCls: 'text-slate-500' },
  { text: 'paypal.com.', cls: 'text-danger bg-danger/10', note: 'A brand name placed in front of the real domain', noteCls: 'text-danger' },
  { text: 'account-verify.top', cls: 'text-warn bg-warn/10', note: 'The domain that actually owns this page', noteCls: 'text-warn' },
  { text: '/login', cls: 'text-cyan2 bg-cyan2/10', note: 'Asks you to sign in', noteCls: 'text-cyan2' },
]

const FEATURES = [
  { icon: ScanSearch, title: 'Scan without clicking', body: 'Paste a link and get a risk score, a verdict and the exact reasons. The URL is read as text and never opened.' },
  { icon: History, title: 'Keep a record', body: 'Every scan is saved. Search past results, filter by verdict and delete what you no longer need.' },
  { icon: BarChart3, title: 'See the trends', body: 'Charts show how many links were safe, suspicious or phishing, and which warning signs appear most.' },
  { icon: FileText, title: 'Share a report', body: 'Download a PDF with the score, evidence and recommended next steps for your team.' },
]

export default function Landing() {
  const { user } = useAuth()
  return (
    <div className="min-h-full">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          {user ? <Link to="/dashboard" className="btn-primary">Open dashboard</Link> : (
            <>
              <Link to="/login" className="btn-ghost">Sign in</Link>
              <Link to="/register" className="btn-primary">Get started</Link>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-14 sm:pt-20">
        <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-6xl">
          Find out who a link really belongs to before you click it.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-slate-400">
          CyberShield AI reads the structure of a URL, scores how likely it is to be phishing, and tells you which parts looked wrong.
        </p>

        <div className="glass mt-12 max-w-4xl p-6 sm:p-8" aria-label="Example of how a URL is read">
          <p className="mb-5 text-sm text-muted">Example of how a URL is read (illustration, not a scan result)</p>
          <div className="flex flex-wrap items-start gap-y-6 font-mono text-lg sm:text-2xl">
            {PARTS.map((p) => (
              <div key={p.text} className="max-w-[14rem] pr-1">
                <span className={`rounded px-1 py-0.5 ${p.cls}`}>{p.text}</span>
                <p className={`mt-2 font-sans text-xs leading-snug ${p.noteCls}`}>{p.note}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link to={user ? '/scanner' : '/register'} className="btn-primary px-6 py-3 text-base">Scan a URL</Link>
          <a href="#how" className="btn-ghost px-6 py-3 text-base">How it works</a>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 pb-20">
        <h2 className="mb-8 text-2xl font-bold text-white">What you get</h2>
        <div className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-neon/10 text-neon"><Icon className="h-5 w-5" /></span>
              <div>
                <h3 className="font-semibold text-white">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{body}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-12 max-w-2xl text-sm text-muted">
          Automated detection can be wrong in both directions. Use CyberShield AI as one signal alongside your own judgement, and verify important sites through a channel you trust.
        </p>
      </section>
    </div>
  )
}
