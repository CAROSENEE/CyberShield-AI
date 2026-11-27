import Card from '../components/Card'
import Disclaimer from '../components/Disclaimer'
import EngineBanner from '../components/EngineBanner'
import PageHeader from '../components/PageHeader'

const STEPS = [
  ['Validate', 'The submitted text is checked for length, scheme (http/https only) and a valid hostname.'],
  ['Extract', 'The URL is split into parts and 28 numeric features are computed, such as length, subdomain count, IP use, risky keywords and brand look-alikes. Nothing is fetched.'],
  ['Score', 'A trained Random Forest model estimates phishing likelihood. If no model is installed, a transparent rule-based heuristic is used and labelled as such.'],
  ['Explain', 'Rule-based observations list which warning signs were present, and the verdict is mapped to Legitimate (0-29), Suspicious (30-59) or Phishing (60-100).'],
]

const STACK = ['React + Vite', 'Tailwind CSS', 'React Router', 'Recharts', 'FastAPI', 'Pydantic', 'SQLAlchemy + SQLite', 'JWT + bcrypt', 'scikit-learn', 'ReportLab']

export default function About() {
  return (
    <>
      <PageHeader title="About CyberShield AI" subtitle="A phishing URL detection platform that combines URL feature analysis with machine learning." />
      <div className="space-y-5">
        <EngineBanner />
        <Card title="How a scan works">
          <ol className="space-y-4">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-neon/10 font-mono text-sm text-neon">{i + 1}</span>
                <p className="text-sm text-slate-300"><span className="font-semibold text-white">{t}.</span> {d}</p>
              </li>
            ))}
          </ol>
        </Card>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Limitations">
            <ul className="list-disc space-y-2 pl-5 text-sm text-slate-300 marker:text-warn">
              <li>Only the URL text is examined. Page content, certificates, domain age and reputation feeds are not checked.</li>
              <li>Legitimate sites can look unusual (false positives) and well-crafted phishing links can look ordinary (false negatives).</li>
              <li>Model confidence is the model's own probability estimate and is not calibrated.</li>
              <li>Model quality depends entirely on the dataset it was trained on.</li>
            </ul>
          </Card>
          <Card title="Technology">
            <div className="flex flex-wrap gap-2">
              {STACK.map((s) => <span key={s} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-slate-300">{s}</span>)}
            </div>
          </Card>
        </div>
        <Disclaimer />
      </div>
    </>
  )
}
