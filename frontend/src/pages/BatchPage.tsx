import { useState, ChangeEvent } from 'react'
import { Upload, Download, Loader2, FileSpreadsheet } from 'lucide-react'
import { api, type BatchResult } from '../lib/api'
import { LabelBadge } from '../components/LabelBadge'

export function BatchPage() {
  const [file, setFile] = useState<File | null>(null)
  const [deepScan, setDeepScan] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<BatchResult | null>(null)

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    setFile(e.target.files?.[0] ?? null)
    setError(null)
  }

  async function handleRun() {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.scanBatch(file, deepScan)
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses file')
    } finally {
      setLoading(false)
    }
  }

  function downloadSample() {
    const sample =
      'url\nhttps://www.google.com\nhttps://www.tokopedia.com\nhttp://paypa1-secure-login.xyz/verify\nhttp://192.168.1.10/bca-login.php\nhttps://bit.ly/bonus-dana-gratis\n'
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'contoh_daftar_link.csv'
    a.click()
  }

  function exportResults() {
    if (!data) return
    const rows = [
      ['url', 'domain', 'status', 'skor_risiko', 'keyakinan_ai'],
      ...data.results.map((r) => [r.url, r.domain, r.label, String(r.risk_score), String(r.ml_probability)]),
    ]
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'hasil_cek_link_phishguard.csv'
    a.click()
  }

  return (
    <div className="space-y-6">
      <div className="nex-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-charcoal flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-brand" />
              Periksa Banyak Link Sekaligus
            </h1>
            <p className="text-sm text-ink-muted mt-1">
              Punya banyak link yang ingin dicek? Unggah file daftar link (CSV atau TXT, maksimal 500 link sekali
              unggah).
            </p>
          </div>
          <button
            onClick={downloadSample}
            className="px-4 py-2 rounded-md bg-silver hover:bg-slate-200/70 border border-slate-200 text-xs font-medium text-charcoal flex items-center gap-2 transition"
          >
            <Download className="w-4 h-4 text-brand" />
            Unduh Contoh File
          </button>
        </div>

        <label className="block border-2 border-dashed border-slate-300 hover:border-brand rounded-xl p-10 text-center cursor-pointer transition bg-silver/70">
          <input type="file" accept=".csv,.txt" onChange={onFileChange} className="hidden" />
          <Upload className="w-8 h-8 text-brand mx-auto mb-2" />
          <p className="text-sm font-medium text-charcoal">
            {file ? file.name : 'Klik di sini untuk memilih file CSV atau TXT'}
          </p>
          <p className="text-xs text-ink-light mt-1">
            {file ? `${(file.size / 1024).toFixed(1)} KB siap diperiksa` : 'Satu link per baris, maksimal 500 link'}
          </p>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-xs text-ink-muted cursor-pointer">
            <input
              type="checkbox"
              checked={deepScan}
              onChange={(e) => setDeepScan(e.target.checked)}
              className="rounded border-slate-300 text-brand focus:ring-brand"
            />
            Periksa lebih lengkap (cek usia situs & koneksi — sedikit lebih lama untuk banyak link)
          </label>

          <button
            onClick={handleRun}
            disabled={!file || loading}
            className="nex-btn-primary px-5 py-2.5 text-sm flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {loading ? 'Sedang memeriksa...' : 'Mulai Periksa'}
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>
        )}
      </div>

      {data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <SummaryBox label="Total Link" value={data.total} cls="text-charcoal" />
            <SummaryBox label="Aman" value={data.summary.safe} cls="text-[#2E7D31]" />
            <SummaryBox label="Mencurigakan" value={data.summary.suspicious} cls="text-amber-600" />
            <SummaryBox label="Penipuan (Phishing)" value={data.summary.phishing} cls="text-rose-600" />
          </div>

          <div className="nex-card overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-sm text-charcoal">Hasil Pemeriksaan</h2>
              <button
                onClick={exportResults}
                className="px-3 py-1.5 rounded-md bg-brand-tint hover:bg-[#C8E6C9] text-brand-dark text-xs font-medium flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                Simpan Hasil (CSV)
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-ink-muted bg-silver">
                  <tr>
                    <th className="px-4 py-3">Alamat Link</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Tingkat Risiko</th>
                    <th className="px-4 py-3">Keyakinan AI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.results.map((r, i) => (
                    <tr key={i} className="hover:bg-silver/60">
                      <td className="px-4 py-3 font-mono text-xs text-charcoal max-w-md truncate" title={r.url}>
                        {r.url}
                      </td>
                      <td className="px-4 py-3">
                        <LabelBadge label={r.label} />
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-charcoal">{r.risk_score}/100</td>
                      <td className="px-4 py-3 font-mono text-ink-muted">{(r.ml_probability * 100).toFixed(0)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SummaryBox({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className="nex-card p-5">
      <div className="text-xs text-ink-muted">{label}</div>
      <div className={`text-2xl font-bold mt-1 ${cls}`}>{value}</div>
    </div>
  )
}
