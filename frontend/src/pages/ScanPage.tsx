import { useState, FormEvent } from 'react'
import { Search, Loader2, Sparkles, Wifi, Cpu, ShieldCheck, Globe, ArrowRight } from 'lucide-react'
import { api, type ScanResult } from '../lib/api'
import { ResultCard } from '../components/ResultCard'
import { LogoMark } from '../components/Logo'

const EXAMPLES = [
  { label: 'Google (Aman)', url: 'https://www.google.com/search?q=cyber+security' },
  { label: 'KlikBCA (Aman)', url: 'https://www.klikbca.com' },
  { label: 'Link Palsu PayPal', url: 'http://paypa1-secure-login.xyz/account/verify?id=8821' },
  { label: 'Link Palsu BCA', url: 'http://192.168.10.45/bca/login-update.php' },
  { label: 'Link Pendek Mencurigakan', url: 'https://bit.ly/claim-hadiah-dana-gratis' },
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
      setError(err instanceof Error ? err.message : 'Gagal memeriksa tautan. Pastikan alamat situs sudah benar.')
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    runScan(url)
  }

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="bg-silver rounded-2xl border border-slate-200/70 px-6 py-10 sm:px-12 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-8 space-y-6">
            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-ink leading-[1.15]">
                Cek keamanan <span className="text-brand">tautan</span> sebelum Anda klik
              </h1>
              <p className="text-sm sm:text-base text-ink-muted max-w-2xl leading-relaxed">
                Ragu dengan link dari pesan, email, atau media sosial? Tempel alamatnya di bawah ini. Kami bantu
                periksa apakah situs tersebut aman atau penipuan dalam hitungan detik.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 max-w-2xl">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-5 h-5 text-ink-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Tempel link di sini, contoh: https://contoh-situs.com"
                    className="w-full pl-11 pr-4 py-3.5 rounded-md bg-white border border-slate-300 text-charcoal placeholder:text-ink-light text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !url.trim()}
                  className="nex-btn-primary px-6 py-3.5 text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{loading ? 'Sedang memeriksa...' : 'Periksa Link'}</span>
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={deepScan}
                    onChange={(e) => setDeepScan(e.target.checked)}
                    className="rounded border-slate-300 text-brand focus:ring-brand"
                  />
                  <Wifi className="w-3.5 h-3.5 text-brand" />
                  <span>Periksa lebih lengkap (cek usia situs & keamanan koneksi)</span>
                </label>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap text-xs text-ink-muted pt-1">
                <Sparkles className="w-3.5 h-3.5 text-brand" />
                <span>Coba contoh:</span>
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={() => {
                      setUrl(ex.url)
                      runScan(ex.url)
                    }}
                    className="px-2.5 py-1 rounded-md bg-white hover:bg-brand-tint hover:text-brand-dark border border-slate-200 text-ink transition"
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </form>

            {error && (
              <div className="max-w-2xl p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {error}
              </div>
            )}
          </div>

          {/* Right summary card */}
          <div className="lg:col-span-4 hidden lg:block">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-soft p-6 space-y-5">
              <div className="w-14 h-14 rounded-xl bg-brand-tint flex items-center justify-center">
                <LogoMark className="w-9 h-9" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand">Perlindungan 3 Lapis</p>
                <p className="text-lg font-semibold text-charcoal">Cepat, Jelas & Transparan</p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Belajar dari lebih dari 518.000 alamat situs asli dan palsu untuk membantu Anda menghindari jebakan
                  penipuan online.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-center">
                <div className="p-2.5 rounded-lg bg-silver">
                  <p className="text-lg font-bold text-charcoal">43</p>
                  <p className="text-[11px] text-ink-muted">Pola Dicek</p>
                </div>
                <div className="p-2.5 rounded-lg bg-silver">
                  <p className="text-lg font-bold text-brand">Jelas</p>
                  <p className="text-[11px] text-ink-muted">Disertai Alasan</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Result */}
      {result && <ResultCard result={result} />}

      {/* 3-column plain-language feature cards */}
      {!result && (
        <section className="space-y-8 py-2">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold text-ink">
              Bagaimana PhishGuard melindungi Anda?
            </h2>
            <p className="text-sm text-ink-muted">
              Setiap tautan diperiksa lewat tiga langkah sederhana agar hasilnya akurat dan mudah dimengerti.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FeatureCard
              icon={Cpu}
              title="Analisis Cerdas Otomatis"
              desc="Membaca puluhan pola pada alamat link untuk mengenali ciri penipuan, lalu menjelaskan alasannya dengan jelas."
            />
            <FeatureCard
              icon={ShieldCheck}
              title="Deteksi Situs Tiruan"
              desc="Mengenali alamat palsu yang sengaja dibuat mirip bank, dompet digital, atau layanan resmi agar Anda tidak tertipu."
            />
            <FeatureCard
              icon={Globe}
              title="Cek Keaslian Situs"
              desc="Memeriksa apakah situs tersebut aktif, sudah lama berdiri, dan memiliki koneksi aman yang terverifikasi."
            />
          </div>
        </section>
      )}
    </div>
  )
}

function FeatureCard({ icon: Icon, title, desc }: { icon: typeof Cpu; title: string; desc: string }) {
  return (
    <div className="nex-card p-7 text-center space-y-3 hover:shadow-soft transition">
      <div className="w-12 h-12 rounded-tl-xl rounded-br-xl rounded-tr-md rounded-bl-md bg-brand-tint text-brand flex items-center justify-center mx-auto">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-semibold text-charcoal">{title}</h3>
      <p className="text-sm text-ink-muted leading-relaxed">{desc}</p>
    </div>
  )
}
