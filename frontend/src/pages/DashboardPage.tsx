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

const PIE_COLORS = ['#4CAF4F', '#F59E0B', '#E53835']

export function DashboardPage() {
  const [stats, setStats] = useState<StatsData | null>(null)

  useEffect(() => {
    api.stats().then(setStats).catch(() => {})
  }, [])

  if (!stats) {
    return <div className="nex-card p-10 text-center text-ink-muted">Memuat ringkasan pemeriksaan...</div>
  }

  const pieData = [
    { name: 'Aman', value: stats.by_label.safe },
    { name: 'Mencurigakan', value: stats.by_label.suspicious },
    { name: 'Penipuan', value: stats.by_label.phishing },
  ]

  return (
    <div className="space-y-6">
      <div className="bg-silver rounded-2xl border border-slate-200/70 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink leading-snug">
            Ringkasan pemeriksaan <span className="text-brand">Anda</span>
          </h1>
          <p className="text-sm text-ink-muted">
            Lihat berapa banyak tautan yang sudah diperiksa, mana yang aman, dan mana yang terindikasi berbahaya.
          </p>
        </div>
        <div className="lg:col-span-7 grid grid-cols-2 gap-4">
          <KpiCard icon={Activity} label="Total Diperiksa" value={stats.total_scans} color="text-charcoal" />
          <KpiCard icon={ShieldCheck} label="Tautan Aman" value={stats.by_label.safe} color="text-brand" />
          <KpiCard icon={AlertTriangle} label="Perlu Waspada" value={stats.by_label.suspicious} color="text-amber-600" />
          <KpiCard icon={ShieldAlert} label="Terindikasi Penipuan" value={stats.by_label.phishing} color="text-rose-600" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 nex-card p-6 space-y-4">
          <h2 className="font-semibold text-charcoal flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-brand" />
            Aktivitas Pemeriksaan 14 Hari Terakhir
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" />
                <XAxis dataKey="date" tick={{ fill: '#717171', fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fill: '#717171', fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #E5EAF0', borderRadius: 10 }} />
                <Area type="monotone" dataKey="safe" name="Aman" stackId="1" stroke="#4CAF4F" fill="#4CAF4F" fillOpacity={0.25} />
                <Area type="monotone" dataKey="suspicious" name="Mencurigakan" stackId="1" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.25} />
                <Area type="monotone" dataKey="phishing" name="Penipuan" stackId="1" stroke="#E53835" fill="#E53835" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 nex-card p-6 space-y-4">
          <h2 className="font-semibold text-charcoal">Perbandingan Hasil</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={4}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #E5EAF0', borderRadius: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-xs text-ink-muted">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-brand" />Aman</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" />Mencurigakan</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-600" />Penipuan</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 nex-card p-6 space-y-4">
          <h2 className="font-semibold text-charcoal">Akhiran Situs Paling Sering Berbahaya</h2>
          {stats.top_tlds.length === 0 ? (
            <p className="text-sm text-ink-light">Belum ada tautan berbahaya yang tercatat.</p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.top_tlds} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" />
                  <XAxis type="number" tick={{ fill: '#717171', fontSize: 11 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="tld" tick={{ fill: '#4D4D4D', fontSize: 12 }} width={60} tickFormatter={(v) => `.${v}`} />
                  <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #E5EAF0', borderRadius: 10 }} />
                  <Bar dataKey="count" name="Jumlah" fill="#4CAF4F" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 nex-card p-6 space-y-4">
          <h2 className="font-semibold text-charcoal">Tautan Berbahaya Terbaru</h2>
          {stats.latest_threats.length === 0 ? (
            <p className="text-sm text-ink-light">Belum ada tautan berbahaya terdeteksi.</p>
          ) : (
            <div className="space-y-2.5">
              {stats.latest_threats.map((t) => (
                <div key={t.id} className="p-3 rounded-lg bg-silver border border-slate-200/70 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-charcoal truncate" title={t.url}>
                      {t.url}
                    </p>
                    <p className="text-[11px] text-ink-light mt-0.5">{new Date(t.created_at).toLocaleString('id-ID')}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-semibold text-rose-600">{t.risk_score}/100</span>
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
    <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex items-center gap-3.5 shadow-card">
      <div className="p-2.5 rounded-lg bg-brand-tint text-brand">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className={`text-2xl font-bold leading-none ${color}`}>{value.toLocaleString()}</p>
        <p className="text-xs text-ink-muted mt-1">{label}</p>
      </div>
    </div>
  )
}
