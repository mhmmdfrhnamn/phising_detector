import { useEffect, useState } from 'react'
import { History, Search, Download, Trash2, X, ChevronLeft, ChevronRight } from 'lucide-react'
import { api, type HistoryPage as HistoryPageData, type ScanResult } from '../lib/api'
import { LabelBadge } from '../components/LabelBadge'
import { ResultCard } from '../components/ResultCard'

export function HistoryPage() {
  const [data, setData] = useState<HistoryPageData | null>(null)
  const [page, setPage] = useState(1)
  const [label, setLabel] = useState('')
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<ScanResult | null>(null)
  const [loading, setLoading] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const res = await api.history({ page, page_size: 15, label: label || undefined, q: q || undefined })
      setData(res)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [page, label])

  async function openDetail(id: number) {
    const res = await api.historyDetail(id)
    setSelected(res)
  }

  async function handleClear() {
    if (!confirm('Hapus semua riwayat pemeriksaan?')) return
    await api.clearHistory()
    setPage(1)
    load()
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1

  return (
    <div className="space-y-6">
      <div className="nex-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-charcoal flex items-center gap-2">
              <History className="w-5 h-5 text-brand" />
              Riwayat Pemeriksaan ({data?.total ?? 0})
            </h1>
            <p className="text-xs text-ink-muted mt-1">
              Klik salah satu tautan di bawah untuk melihat rincian hasil pemeriksaannya.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/api/history/export"
              className="px-3.5 py-2 rounded-md bg-silver hover:bg-slate-200/70 border border-slate-200 text-xs font-medium text-charcoal flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-brand" />
              Simpan CSV
            </a>
            <button
              onClick={handleClear}
              className="px-3.5 py-2 rounded-md bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Semua
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-ink-light absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (setPage(1), load())}
              placeholder="Cari alamat situs, lalu tekan Enter..."
              className="w-full pl-10 pr-4 py-2 rounded-md bg-silver border border-slate-200 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            />
          </div>
          <select
            value={label}
            onChange={(e) => {
              setLabel(e.target.value)
              setPage(1)
            }}
            className="px-3.5 py-2 rounded-md bg-silver border border-slate-200 text-sm text-charcoal"
          >
            <option value="">Semua Status</option>
            <option value="safe">Aman</option>
            <option value="suspicious">Mencurigakan</option>
            <option value="phishing">Penipuan (Phishing)</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-ink-muted bg-silver">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Alamat Link</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Risiko</th>
                <th className="px-4 py-3">Asal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-ink-muted">
                    Memuat riwayat...
                  </td>
                </tr>
              )}
              {!loading && data?.items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-ink-light">
                    Belum ada link yang diperiksa.
                  </td>
                </tr>
              )}
              {!loading &&
                data?.items.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => openDetail(item.id)}
                    className="hover:bg-silver/80 cursor-pointer transition"
                  >
                    <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap">
                      {new Date(item.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal max-w-md truncate" title={item.url}>
                      {item.url}
                    </td>
                    <td className="px-4 py-3">
                      <LabelBadge label={item.label} />
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-charcoal">{item.risk_score}/100</td>
                    <td className="px-4 py-3 text-xs text-ink-light capitalize">{item.source}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="p-2 rounded-md bg-silver hover:bg-slate-200 border border-slate-200 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-2 rounded-md bg-silver hover:bg-slate-200 border border-slate-200 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Detail modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-charcoal/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-silver border border-slate-200 rounded-2xl p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-charcoal">Rincian Pemeriksaan #{selected.id}</h2>
              <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-slate-200 text-ink-muted">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ResultCard result={selected} />
          </div>
        </div>
      )}
    </div>
  )
}
