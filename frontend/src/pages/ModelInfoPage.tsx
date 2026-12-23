import { useEffect, useState } from 'react'
import { Cpu, Database, CheckCircle2, Layers } from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { api, type ModelInfo } from '../lib/api'

export function ModelInfoPage() {
  const [info, setInfo] = useState<ModelInfo | null>(null)

  useEffect(() => {
    api.modelInfo().then(setInfo).catch(() => {})
  }, [])

  if (!info) {
    return <div className="nex-card p-10 text-center text-ink-muted">Memuat informasi sistem...</div>
  }

  const tm = info.test_metrics ?? {}
  const cm = info.confusion_matrix?.matrix
  const topImp = (info.feature_importance ?? []).slice(0, 12)

  return (
    <div className="space-y-6">
      {/* Intro banner explaining this page simply */}
      <div className="bg-silver rounded-2xl border border-slate-200/70 p-6 space-y-1">
        <h1 className="text-2xl font-semibold text-charcoal">Seberapa Akurat Sistem Ini?</h1>
        <p className="text-sm text-ink-muted">
          Halaman ini menampilkan hasil pengujian sistem kecerdasan buatan PhishGuard pada puluhan ribu tautan nyata
          (disertai metrik teknis lengkap untuk keperluan evaluasi akademis).
        </p>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard label="Mesin AI Terbaik" value={info.model_name} sub={`${info.feature_count} pola alamat`} accent="text-brand" />
        <MetricCard label="Ketepatan Total" value={pct(tm.accuracy)} sub="Accuracy pada data uji" accent="text-charcoal" />
        <MetricCard label="Akurasi Peringatan" value={pct(tm.precision)} sub="Precision (minim salah tuduh)" accent="text-charcoal" />
        <MetricCard label="Daya Tangkap Penipuan" value={pct(tm.recall)} sub="Recall pada link phishing" accent="text-charcoal" />
        <MetricCard label="Skor Keseimbangan" value={pct(tm.f1)} sub={`ROC-AUC ${pct(tm.roc_auc)}`} accent="text-brand" />
      </div>

      {/* Dataset summary */}
      {info.dataset && (
        <div className="bg-silver rounded-xl border border-slate-200/80 p-5 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-brand">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-charcoal">
                Dilatih dari {info.dataset.total.toLocaleString()} contoh tautan unik
              </p>
              <p className="text-xs text-ink-muted">
                Tautan aman: {info.dataset.legitimate.toLocaleString()} • Tautan penipuan:{' '}
                {info.dataset.phishing.toLocaleString()} • Diuji pada {info.dataset.test.toLocaleString()} tautan baru
              </p>
            </div>
          </div>
          {info.cross_validation && (
            <div className="flex items-center gap-2 text-xs text-[#2E7D31] bg-[#E8F5E9] border border-[#C8E6C9] px-3 py-1.5 rounded-lg font-medium">
              <CheckCircle2 className="w-4 h-4" />
              Uji Stabilitas (5-Fold CV): {(info.cross_validation.f1.mean * 100).toFixed(1)}% ±{' '}
              {(info.cross_validation.f1.std * 100).toFixed(1)}%
            </div>
          )}
        </div>
      )}

      {/* Algorithm comparison */}
      {info.comparison_validation && (
        <div className="nex-card p-6 space-y-5">
          <div>
            <h2 className="font-semibold text-charcoal flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand" />
              Perbandingan 4 Metode Kecerdasan Buatan
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Kami menguji empat algoritma berbeda dan memilih yang paling akurat serta paling cepat.
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-ink-muted bg-silver">
                <tr>
                  <th className="px-4 py-3">Algoritma</th>
                  <th className="px-4 py-3">Accuracy</th>
                  <th className="px-4 py-3">Precision</th>
                  <th className="px-4 py-3">Recall</th>
                  <th className="px-4 py-3">F1-Score</th>
                  <th className="px-4 py-3">ROC-AUC</th>
                  <th className="px-4 py-3">Waktu Latih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {info.comparison_validation.map((row) => (
                  <tr key={row.model} className={row.model === info.model_name ? 'bg-brand-tint/60' : ''}>
                    <td className="px-4 py-3 font-medium text-charcoal">
                      {row.model}
                      {row.model === info.model_name && (
                        <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-brand text-white font-semibold">
                          Dipakai
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono">{pct(row.accuracy)}</td>
                    <td className="px-4 py-3 font-mono">{pct(row.precision)}</td>
                    <td className="px-4 py-3 font-mono">{pct(row.recall)}</td>
                    <td className="px-4 py-3 font-mono font-semibold text-charcoal">{pct(row.f1)}</td>
                    <td className="px-4 py-3 font-mono">{pct(row.roc_auc)}</td>
                    <td className="px-4 py-3 font-mono text-ink-muted">{row.train_time_s}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={info.comparison_validation}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" />
                <XAxis dataKey="model" tick={{ fill: '#4D4D4D', fontSize: 12 }} />
                <YAxis domain={[0.6, 1]} tick={{ fill: '#717171', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #E5EAF0', borderRadius: 10 }} />
                <Legend />
                <Bar dataKey="accuracy" name="Accuracy" fill="#263238" radius={[4, 4, 0, 0]} />
                <Bar dataKey="precision" name="Precision" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="recall" name="Recall" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="f1" name="F1-Score" fill="#4CAF4F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Confusion matrix + SHAP importance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {cm && (
          <div className="lg:col-span-5 nex-card p-6 space-y-4">
            <div>
              <h2 className="font-semibold text-charcoal">Ringkasan Tebakan Benar vs Salah</h2>
              <p className="text-xs text-ink-muted mt-0.5">Confusion Matrix pada 77.778 tautan uji.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <CmCell label="Aman & Ditebak Aman" value={cm[0][0]} cls="bg-[#E8F5E9] border-[#C8E6C9] text-[#1B5E1F]" />
              <CmCell label="Aman Tapi Dicurigai" value={cm[0][1]} cls="bg-amber-50 border-amber-200 text-amber-800" />
              <CmCell label="Penipuan yang Lolos" value={cm[1][0]} cls="bg-rose-50 border-rose-200 text-rose-800" />
              <CmCell label="Penipuan Berhasil Ditangkap" value={cm[1][1]} cls="bg-slate-100 border-slate-300 text-charcoal" />
            </div>
          </div>
        )}

        {topImp.length > 0 && (
          <div className="lg:col-span-7 nex-card p-6 space-y-4">
            <div>
              <h2 className="font-semibold text-charcoal flex items-center gap-2">
                <Cpu className="w-4 h-4 text-brand" />
                12 Ciri Alamat Paling Berpengaruh
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">Pola yang paling sering dipakai AI untuk membedakan situs asli dan palsu.</p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topImp} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" />
                  <XAxis type="number" tick={{ fill: '#717171', fontSize: 11 }} />
                  <YAxis type="category" dataKey="feature" tick={{ fill: '#4D4D4D', fontSize: 11 }} width={145} />
                  <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #E5EAF0', borderRadius: 10 }} />
                  <Bar dataKey="importance" name="Tingkat Pengaruh" fill="#4CAF4F" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Report figures */}
      {info.figures && info.figures.length > 0 && (
        <div className="nex-card p-6 space-y-4">
          <h2 className="font-semibold text-charcoal">Grafik Hasil Pengujian</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {info.figures.map((fig) => (
              <div key={fig} className="rounded-xl overflow-hidden border border-slate-200 bg-white p-2">
                <img src={`/figures/${fig}`} alt={fig} className="w-full h-auto" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function pct(v?: number) {
  return v != null ? `${(v * 100).toFixed(2)}%` : '-'
}

function MetricCard({ label, value, sub, accent }: { label: string; value: string; sub: string; accent: string }) {
  return (
    <div className="nex-card p-4">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${accent}`}>{value}</p>
      <p className="text-[11px] text-ink-light mt-0.5">{sub}</p>
    </div>
  )
}

function CmCell({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className={`p-4 rounded-xl border ${cls}`}>
      <p className="text-2xl font-bold font-mono">{value.toLocaleString()}</p>
      <p className="text-[11px] opacity-90 mt-1">{label}</p>
    </div>
  )
}
