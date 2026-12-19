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
    a.download = 'sample_urls.csv'
    a.click()
  }

  function exportResults() {
    if (!data) return
    const rows = [
      ['url', 'domain', 'label', 'risk_score', 'ml_probability'],
      ...data.results.map((r) => [r.url, r.domain, r.label, String(r.risk_score), String(r.ml_probability)]),
    ]
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'phishguard_batch_results.csv'
    a.click()
  }

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
              Batch Scan URL (CSV / TXT)
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Upload file CSV (kolom <code className="font-mono text-slate-300">url</code>) atau TXT (1 URL per baris),
              maksimal 500 URL per batch.
            </p>
          </div>
          <button
            onClick={downloadSample}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-2 transition"
          >
            <Download className="w-4 h-4" />
            Download Contoh CSV
          </button>
        </div>

        <label className="block border-2 border-dashed border-slate-700 hover:border-indigo-500/70 rounded-2xl p-8 text-center cursor-pointer transition bg-slate-950/40">
          <input type="file" accept=".csv,.txt" onChange={onFileChange} className="hidden" />
          <Upload className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-200">
            {file ? file.name : 'Klik untuk memilih file CSV atau TXT'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {file ? `${(file.size / 1024).toFixed(1)} KB siap dipindai` : 'Format didukung: .csv, .txt'}
          </p>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={deepScan}
              onChange={(e) => setDeepScan(e.target.checked)}
              className="rounded border-slate-700 bg-slate-900 text-indigo-500"
            />
            Aktifkan Deep Scan (WHOIS/DNS/SSL — lebih lambat untuk banyak URL)
          </label>

          <button
            onClick={handleRun}
            disabled={!file || loading}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center gap-2 transition"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {loading ? 'Memindai...' : 'Mulai Batch Scan'}
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm">{error}</div>
        )}
      </div>

      {data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <SummaryBox label="Total URL" value={data.total} cls="text-white" />
            <SummaryBox label="Aman" value={data.summary.safe} cls="text-emerald-400" />
            <SummaryBox label="Mencurigakan" value={data.summary.suspicious} cls="text-amber-400" />
            <SummaryBox label="Phishing" value={data.summary.phishing} cls="text-rose-400" />
          </div>

          <div className="glass-card overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="font-semibold text-sm text-slate-200">Hasil Batch Scan</h2>
              <button
                onClick={exportResults}
                className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-400 bg-slate-950/60">
                  <tr>
                    <th className="px-4 py-3">URL</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Skor</th>
                    <th className="px-4 py-3">ML Prob</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {data.results.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-xs text-slate-200 max-w-md truncate" title={r.url}>
                        {r.url}
                      </td>
                      <td className="px-4 py-3">
                        <LabelBadge label={r.label} />
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-100">{r.risk_score}/100</td>
                      <td className="px-4 py-3 font-mono text-slate-400">{(r.ml_probability * 100).toFixed(1)}%</td>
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
    <div className="glass-card p-4">
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`text-2xl font-bold mt-1 ${cls}`}>{value}</div>
    </div>
  )
}
