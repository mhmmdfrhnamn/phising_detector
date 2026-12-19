import { Globe, Lock, Server, Shield, Cpu, Info, AlertCircle } from 'lucide-react'
import type { ScanResult } from '../lib/api'
import { LabelBadge } from './LabelBadge'
import { RiskGauge } from './RiskGauge'

const SOURCE_BADGE: Record<string, string> = {
  ml: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  rule: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  intel: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
}

export function ResultCard({ result }: { result: ScanResult }) {
  const { details } = result
  const shap = details.ml?.explanation ?? []
  const intel = details.intel
  const breakdown = details.score_breakdown

  return (
    <div className="space-y-6">
      {/* Top verdict + reasons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 glass-card p-6 flex flex-col items-center text-center justify-between">
          <div className="space-y-2 w-full">
            <LabelBadge label={result.label} size="lg" />
            <p className="text-xs font-mono text-slate-400 break-all pt-2 line-clamp-2" title={result.url}>
              {result.url}
            </p>
          </div>

          <div className="my-2">
            <RiskGauge score={result.risk_score} label={result.label} />
          </div>

          <div className="w-full space-y-2 text-xs border-t border-slate-800 pt-4">
            <div className="flex justify-between text-slate-400">
              <span>Keyakinan ML ({details.ml?.model})</span>
              <span className="font-mono text-slate-200">{(result.ml_probability * 100).toFixed(1)}%</span>
            </div>
            {breakdown && (
              <div className="flex justify-between text-slate-400">
                <span>Kontribusi (ML / Rule / Intel)</span>
                <span className="font-mono text-slate-200">
                  {breakdown.ml} / {breakdown.rules >= 0 ? `+${breakdown.rules}` : breakdown.rules} /{' '}
                  {breakdown.intel >= 0 ? `+${breakdown.intel}` : breakdown.intel}
                </span>
              </div>
            )}
            <div className="flex justify-between text-slate-400">
              <span>Waktu analisis</span>
              <span className="font-mono text-slate-200">{result.elapsed_ms} ms</span>
            </div>
          </div>
        </div>

        {/* Reasons & heuristic signals */}
        <div className="lg:col-span-8 glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-100 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-indigo-400" />
              Analisis & Alasan Penilaian
            </h3>
            <span className="text-xs text-slate-400">{result.reasons.length} sinyal terdeteksi</span>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {result.reasons.map((r, i) => {
              const positive = r.impact > 0
              return (
                <div
                  key={`${r.code}-${i}`}
                  className="flex items-start justify-between gap-4 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded-md border ${
                          SOURCE_BADGE[r.source] || SOURCE_BADGE.ml
                        }`}
                      >
                        {r.source}
                      </span>
                      <span className="text-sm text-slate-200">{r.description}</span>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold shrink-0 px-2 py-1 rounded-md ${
                      positive
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {positive ? `+${r.impact}` : r.impact}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* SHAP explainability + technical details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* SHAP */}
        <div className="lg:col-span-6 glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-100 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-indigo-400" />
              Explainable AI (Kontribusi Fitur SHAP)
            </h3>
            <span className="text-xs text-slate-400">Top {shap.length} fitur</span>
          </div>

          {shap.length === 0 ? (
            <p className="text-sm text-slate-400">Penjelasan SHAP tidak tersedia untuk scan ini.</p>
          ) : (
            <div className="space-y-3">
              {shap.map((item) => {
                const isPhish = item.direction === 'phishing'
                const width = Math.max(6, Math.min(100, Math.round(item.weight * 100 * 2.5)))
                return (
                  <div key={item.feature} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-200">
                        {item.label}{' '}
                        <span className="font-mono text-slate-400">({item.value})</span>
                      </span>
                      <span className={`font-mono ${isPhish ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {item.shap > 0 ? '+' : ''}
                        {item.shap.toFixed(2)} {isPhish ? '↑ risiko' : '↓ risiko'}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isPhish ? 'bg-rose-500' : 'bg-emerald-500'}`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Technical & Threat Intel details */}
        <div className="lg:col-span-6 glass-card p-6 space-y-4">
          <h3 className="font-semibold text-slate-100 flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-400" />
            Detail Teknis & Threat Intelligence
          </h3>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <DetailItem icon={Globe} label="Registered Domain" value={details.registered_domain || '-'} />
            <DetailItem icon={Shield} label="Protokol / TLD" value={`${(details.scheme || '-').toUpperCase()} / .${details.tld || '-'}`} />
            <DetailItem
              icon={Info}
              label="Peringkat Tranco"
              value={details.tranco_rank ? `#${details.tranco_rank.toLocaleString()}` : 'Tidak di top 100k'}
            />
            <DetailItem
              icon={Server}
              label="DNS / IP"
              value={
                intel?.enabled
                  ? intel.dns?.resolves
                    ? intel.dns.ips?.slice(0, 2).join(', ') || 'Aktif'
                    : 'Tidak dapat di-resolve'
                  : 'Deep scan nonaktif'
              }
            />
            <DetailItem
              icon={Info}
              label="Umur Domain (WHOIS)"
              value={
                intel?.enabled
                  ? intel.whois?.age_days != null
                    ? `${intel.whois.age_days.toLocaleString()} hari (${intel.whois.created})`
                    : intel.whois?.error || 'Tidak tersedia'
                  : 'Deep scan nonaktif'
              }
            />
            <DetailItem
              icon={Lock}
              label="Sertifikat SSL"
              value={
                intel?.enabled
                  ? intel.ssl?.valid === true
                    ? `Valid (${intel.ssl.issuer || 'CA'})`
                    : intel.ssl?.valid === false
                    ? `Tidak valid (${intel.ssl.error})`
                    : intel.ssl?.error || 'Tidak tersedia'
                  : 'Deep scan nonaktif'
              }
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function DetailItem({ icon: Icon, label, value }: { icon: typeof Globe; label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
      <div className="flex items-center gap-1.5 text-slate-400">
        <Icon className="w-3.5 h-3.5" />
        <span>{label}</span>
      </div>
      <div className="font-mono text-slate-200 truncate" title={value}>
        {value}
      </div>
    </div>
  )
}
