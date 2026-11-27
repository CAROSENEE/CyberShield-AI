import { Info } from 'lucide-react'

export default function Disclaimer() {
  return (
    <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      Automated detection can produce false positives and false negatives. Treat results as one signal, not proof. URLs are analysed as text and are never opened.
    </p>
  )
}
