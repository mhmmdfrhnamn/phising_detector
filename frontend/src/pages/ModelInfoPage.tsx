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
    return <div className="glass-card p-10 text-center text-slate-400">Memuat informasi performa model...</div>
  }

  const tm = info.test_metrics ?? {}
  const cm = info.confusion_matrix?.matrix
  const topImp = (info.feature_importance ?? []).slice(0, 12)

  return (
    <div className="space-y-6">
      {/* Overview cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard label="Model Terbaik" value={info.model_name} sub={`${info.feature_count} fitur URL`} accent="text-indigo-400" />
        <MetricCard label="Accuracy (Test)" value={pct(tm.accuracy)} sub="Data uji terpisah" accent="text-emerald-400" />
        <MetricCard label="Precision (Test)" value={pct(tm.precision)} sub={`FPR ${pct(tm.fpr)}`} accent="text-cyan-400" />
        <MetricCard label="Recall (Test)" value={pct(tm.recall)} sub="Deteksi phishing" accent="text-amber-400" />
        <MetricCard label="F1 / ROC-AUC" value={pct(tm.f1)} sub={`AUC ${pct(tm.roc_auc)}`} accent="text-violet-400" />
      </div>

      {/* Dataset summary */}
      {info.dataset && (
        <div className="glass-card p-6 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-indigo-400" />
            <div>
              <p className="font-semibold text-white">
                Dataset Gabungan: {info.dataset.total.toLocaleString()} URL unik
              </p>
              <p className="text-xs text-slate-400">
                Legitimate: {info.dataset.legitimate.toLocaleString()} • Phishing: {info.dataset.phishing.toLocaleString()} •
                Split: {info.dataset.train.toLocaleString()} train / {info.dataset.validation.toLocaleString()} val /{' '}
                {info.dataset.test.toLocaleString()} test
              </p>
            </div>
          </div>
          {info.cross_validation && (
            <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-xl">
              <CheckCircle2 className="w-4 h-4" />
              5-Fold CV F1: {(info.cross_validation.f1.mean * 100).toFixed(2)}% ± {(info.cross_validation.f1.std * 100).toFixed(2)}%
            </div>
          )}
        </div>
      )}

      {/* Algorithm comparison */}
      {info.comparison_validation && (
        <div className="glass-card p-6 space-y-5">
          <h2 className="font-semibold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            Perbandingan 4 Algoritma Machine Learning (Validation Set)
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-400 bg-slate-950/60">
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
              <tbody className="divide-y divide-slate-800/80">
                {info.comparison_validation.map((row) => (
                  <tr key={row.model} className={row.model === info.model_name ? 'bg-indigo-500/10' : ''}>
                    <td className="px-4 py-3 font-medium text-slate-100">
                      {row.model}
                      {row.model === info.model_name && (
                        <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/25 text-indigo-300">
                          Terpilih
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono">{pct(row.accuracy)}</td>
                    <td className="px-4 py-3 font-mono">{pct(row.precision)}</td>
                    <td className="px-4 py-3 font-mono">{pct(row.recall)}</td>
                    <td className="px-4 py-3 font-mono font-semibold text-white">{pct(row.f1)}</td>
                    <td className="px-4 py-3 font-mono">{pct(row.roc_auc)}</td>
                    <td className="px-4 py-3 font-mono text-slate-400">{row.train_time_s}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={info.comparison_validation}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="model" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <YAxis domain={[0.7, 1]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 12 }} />
                <Legend />
                <Bar dataKey="accuracy" name="Accuracy" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="precision" name="Precision" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="recall" name="Recall" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="f1" name="F1-Score" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Confusion matrix + SHAP importance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {cm && (
          <div className="lg:col-span-5 glass-card p-6 space-y-4">
            <h2 className="font-semibold text-white">Confusion Matrix (Test Set)</h2>
            <div className="grid grid-cols-2 gap-3 text-center">
              <CmCell label="True Negative (Aman → Aman)" value={cm[0][0]} cls="bg-emerald-500/15 border-emerald-500/30 text-emerald-300" />
              <CmCell label="False Positive (Aman → Phishing)" value={cm[0][1]} cls="bg-amber-500/15 border-amber-500/30 text-amber-300" />
              <CmCell label="False Negative (Phishing → Aman)" value={cm[1][0]} cls="bg-rose-500/15 border-rose-500/30 text-rose-300" />
              <CmCell label="True Positive (Phishing → Phishing)" value={cm[1][1]} cls="bg-indigo-500/15 border-indigo-500/30 text-indigo-300" />
            </div>
          </div>
        )}

        {topImp.length > 0 && (
          <div className="lg:col-span-7 glass-card p-6 space-y-4">
            <h2 className="font-semibold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-indigo-400" />
              Top 12 Fitur Paling Berpengaruh (Global Mean |SHAP|)
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topImp} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis type="category" dataKey="feature" tick={{ fill: '#cbd5e1', fontSize: 11 }} width={145} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 12 }} />
                  <Bar dataKey="importance" name="Mean |SHAP|" fill="#6366f1" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Report figures */}
      {info.figures && info.figures.length > 0 && (
        <div className="glass-card p-6 space-y-4">
          <h2 className="font-semibold text-white">Grafik Evaluasi (Siap untuk Laporan UAS)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {info.figures.map((fig) => (
              <div key={fig} className="rounded-xl overflow-hidden bg-white p-2">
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
    <div className="glass-card p-4">
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${accent}`}>{value}</p>
      <p className="text-[11px] text-slate-500 mt-0.5">{sub}</p>
    </div>
  )
}

function CmCell({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className={`p-4 rounded-xl border ${cls}`}>
      <p className="text-2xl font-bold font-mono">{value.toLocaleString()}</p>
      <p className="text-[11px] opacity-85 mt-1">{label}</p>
    </div>
  )
}
