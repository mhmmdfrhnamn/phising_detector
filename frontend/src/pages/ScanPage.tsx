import { useState, FormEvent } from 'react'
import { Search, Loader2, Shield, Sparkles, Wifi } from 'lucide-react'
import { api, type ScanResult } from '../lib/api'
import { ResultCard } from '../components/ResultCard'

const EXAMPLES = [
  { label: 'Google (Aman)', url: 'https://www.google.com/search?q=cyber+security' },
  { label: 'KlikBCA (Aman)', url: 'https://www.klikbca.com' },
  { label: 'Typosquat PayPal', url: 'http://paypa1-secure-login.xyz/account/verify?id=8821' },
  { label: 'IP + Brand Abuse', url: 'http://192.168.10.45/bca/login-update.php' },
  { label: 'Shortener Mencurigakan', url: 'https://bit.ly/claim-hadiah-dana-gratis' },
]

export function ScanPage() {
  const [url, setUrl] = useState('')
  const [deepScan, setDeepScan] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ScanResult | null>(null)

  async function runScan(target: string) {
    const trimmed = target.trim()
    if (!trimmed) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.scan(trimmed, deepScan)
      setResult(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memindai URL')
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    runScan(url)
  }

  return (
    <div className="space-y-8">
      {/* Hero / input card */}
      <section className="glass-card p-6 sm:p-10 text-center space-y-6">
        <div className="space-y-2 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-medium">
            <Shield className="w-3.5 h-3.5" />
            Hybrid AI + Heuristic + Threat Intelligence
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            Periksa Keamanan URL Sebelum Anda Klik
          </h1>
          <p className="text-sm sm:text-base text-slate-400">
            Deteksi situs phishing secara real-time dengan model Machine Learning, analisis typosquatting, dan
            penjelasan SHAP yang transparan.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Tempel URL di sini, contoh: https://paypa1-secure-login.xyz/verify"
                className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-slate-950/90 border border-slate-700/80 text-slate-100 placeholder:text-slate-500 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-indigo-600/25 shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              {loading ? 'Menganalisis...' : 'Scan URL'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={deepScan}
                onChange={(e) => setDeepScan(e.target.checked)}
                className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-indigo-500"
              />
              <Wifi className="w-3.5 h-3.5 text-cyan-400" />
              <span>Deep Scan (cek DNS, WHOIS umur domain, sertifikat SSL)</span>
            </label>

            <div className="flex items-center gap-1.5 flex-wrap">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Coba contoh:</span>
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => {
                    setUrl(ex.url)
                    runScan(ex.url)
                  }}
                  className="px-2 py-0.5 rounded-md bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        </form>

        {error && (
          <div className="max-w-3xl mx-auto p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}
      </section>

      {result && <ResultCard result={result} />}
    </div>
  )
}
