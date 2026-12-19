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
    if (!confirm('Hapus semua riwayat scan?')) return
    await api.clearHistory()
    setPage(1)
    load()
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-400" />
            Riwayat Scan ({data?.total ?? 0})
          </h1>
          <div className="flex items-center gap-2">
            <a
              href="/api/history/export"
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </a>
            <button
              onClick={handleClear}
              className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-medium text-rose-300 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Bersihkan
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (setPage(1), load())}
              placeholder="Cari URL atau domain, lalu tekan Enter..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            value={label}
            onChange={(e) => {
              setLabel(e.target.value)
              setPage(1)
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200"
          >
            <option value="">Semua Status</option>
            <option value="safe">Aman</option>
            <option value="suspicious">Mencurigakan</option>
            <option value="phishing">Phishing</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-400 bg-slate-950/70">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">URL</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Skor</th>
                <th className="px-4 py-3">Sumber</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    Memuat riwayat...
                  </td>
                </tr>
              )}
              {!loading && data?.items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Belum ada riwayat scan.
                  </td>
                </tr>
              )}
              {!loading &&
                data?.items.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => openDetail(item.id)}
                    className="hover:bg-slate-800/50 cursor-pointer transition"
                  >
                    <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">
                      {new Date(item.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-200 max-w-md truncate" title={item.url}>
                      {item.url}
                    </td>
                    <td className="px-4 py-3">
                      <LabelBadge label={item.label} />
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-slate-100">{item.risk_score}</td>
                    <td className="px-4 py-3 text-xs uppercase text-slate-400">{item.source}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Detail modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-white">Detail Scan #{selected.id}</h2>
              <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400">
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
