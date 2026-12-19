import { useEffect, useState } from 'react'
import { BarChart3, ShieldAlert, ShieldCheck, AlertTriangle, Activity } from 'lucide-react'
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts'
import { api, type StatsData } from '../lib/api'
import { LabelBadge } from '../components/LabelBadge'

const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444']

export function DashboardPage() {
  const [stats, setStats] = useState<StatsData | null>(null)

  useEffect(() => {
    api.stats().then(setStats).catch(() => {})
  }, [])

  if (!stats) {
    return <div className="glass-card p-10 text-center text-slate-400">Memuat statistik dashboard...</div>
  }

  const pieData = [
    { name: 'Aman', value: stats.by_label.safe },
    { name: 'Mencurigakan', value: stats.by_label.suspicious },
    { name: 'Phishing', value: stats.by_label.phishing },
  ]

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard icon={Activity} label="Total Scan" value={stats.total_scans} color="text-indigo-400" />
        <KpiCard icon={ShieldCheck} label="URL Aman" value={stats.by_label.safe} color="text-emerald-400" />
        <KpiCard icon={AlertTriangle} label="Mencurigakan" value={stats.by_label.suspicious} color="text-amber-400" />
        <KpiCard icon={ShieldAlert} label="Phishing Terdeteksi" value={stats.by_label.phishing} color="text-rose-400" />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 glass-card p-6 space-y-4">
          <h2 className="font-semibold text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            Tren Scan 14 Hari Terakhir
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 12 }} />
                <Area type="monotone" dataKey="safe" name="Aman" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.35} />
                <Area type="monotone" dataKey="suspicious" name="Mencurigakan" stackId="1" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.35} />
                <Area type="monotone" dataKey="phishing" name="Phishing" stackId="1" stroke="#ef4444" fill="#ef4444" fillOpacity={0.4} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 glass-card p-6 space-y-4">
          <h2 className="font-semibold text-white">Distribusi Status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={4}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />Aman</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" />Mencurigakan</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" />Phishing</span>
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 glass-card p-6 space-y-4">
          <h2 className="font-semibold text-white">TLD Paling Sering Berbahaya</h2>
          {stats.top_tlds.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada ancaman tercatat.</p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.top_tlds} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="tld" tick={{ fill: '#e2e8f0', fontSize: 12 }} width={60} tickFormatter={(v) => `.${v}`} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 12 }} />
                  <Bar dataKey="count" name="Jumlah" fill="#f97316" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 glass-card p-6 space-y-4">
          <h2 className="font-semibold text-white">Ancaman Terbaru</h2>
          {stats.latest_threats.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada ancaman terdeteksi.</p>
          ) : (
            <div className="space-y-2.5">
              {stats.latest_threats.map((t) => (
                <div key={t.id} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-slate-200 truncate" title={t.url}>
                      {t.url}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{new Date(t.created_at).toLocaleString('id-ID')}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-semibold text-rose-400">{t.risk_score}/100</span>
                    <LabelBadge label={t.label} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function KpiCard({ icon: Icon, label, value, color }: { icon: typeof Activity; label: string; value: number; color: string }) {
  return (
    <div className="glass-card p-5 flex items-center justify-between">
      <div>
        <p className="text-xs text-slate-400">{label}</p>
        <p className={`text-3xl font-bold mt-1 ${color}`}>{value.toLocaleString()}</p>
      </div>
      <div className={`p-3 rounded-xl bg-slate-800/70 ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  )
}
