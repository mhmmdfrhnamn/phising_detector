import { Globe, Lock, Server, Shield, Cpu, Info, AlertCircle } from 'lucide-react'
import type { Label, ScanResult } from '../lib/api'
import { LabelBadge } from './LabelBadge'
import { RiskGauge } from './RiskGauge'

const SOURCE_META: Record<string, { label: string; cls: string }> = {
  ml: { label: 'Analisis AI', cls: 'bg-[#E8F5E9] text-[#2E7D31] border-[#C8E6C9]' },
  rule: { label: 'Aturan Keamanan', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  intel: { label: 'Info Situs', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
}

const ADVICE: Record<Label, { text: string; cls: string }> = {
  safe: {
    text: 'Tautan ini terlihat aman untuk dibuka.',
    cls: 'bg-[#E8F5E9] text-[#1B5E1F] border-[#C8E6C9]',
  },
  suspicious: {
    text: 'Harap berhati-hati. Ada beberapa tanda mencurigakan pada tautan ini.',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  phishing: {
    text: 'Sebaiknya jangan dibuka atau memasukkan data pribadi. Tautan ini terindikasi penipuan.',
    cls: 'bg-rose-50 text-rose-800 border-rose-200',
  },
}

export function ResultCard({ result }: { result: ScanResult }) {
  const { details } = result
  const shap = details.ml?.explanation ?? []
  const intel = details.intel
  const advice = ADVICE[result.label]

  return (
    <div className="space-y-6">
      {/* Top verdict + reasons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 nex-card p-6 flex flex-col items-center text-center justify-between gap-4">
          <div className="space-y-2 w-full">
            <LabelBadge label={result.label} size="lg" />
            <p className="text-xs font-mono text-ink-muted break-all pt-1 line-clamp-2" title={result.url}>
              {result.url}
            </p>
          </div>

          <RiskGauge score={result.risk_score} label={result.label} />

          <div className={`w-full p-3 rounded-lg border text-xs leading-relaxed font-medium ${advice.cls}`}>
            {advice.text}
          </div>

          <div className="w-full space-y-1.5 text-xs border-t border-slate-100 pt-3">
            <div className="flex justify-between text-ink-muted">
              <span>Tingkat keyakinan AI</span>
              <span className="font-mono font-semibold text-charcoal">{(result.ml_probability * 100).toFixed(0)}%</span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Waktu pemeriksaan</span>
              <span className="font-mono font-semibold text-charcoal">{result.elapsed_ms} md</span>
            </div>
          </div>
        </div>

        {/* Reasons */}
        <div className="lg:col-span-8 nex-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-charcoal flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-brand" />
                Kenapa tautan ini dinilai demikian?
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Tanda hijau mengurangi risiko, sedangkan tanda merah menambah risiko bahaya.
              </p>
            </div>
            <span className="text-xs text-ink-light shrink-0">{result.reasons.length} temuan</span>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {result.reasons.map((r, i) => {
              const positive = r.impact > 0
              const meta = SOURCE_META[r.source] || SOURCE_META.ml
              return (
                <div
                  key={`${r.code}-${i}`}
                  className="flex items-start justify-between gap-4 p-3 rounded-lg bg-silver border border-slate-200/70"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${meta.cls}`}>
                      {meta.label}
                    </span>
                    <span className="text-sm text-charcoal">{r.description}</span>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold shrink-0 px-2 py-1 rounded ${
                      positive ? 'bg-rose-50 text-rose-700' : 'bg-[#E8F5E9] text-[#2E7D31]'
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

      {/* Plain-language feature influence + site info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 nex-card p-6 space-y-4">
          <div>
            <h3 className="font-semibold text-charcoal flex items-center gap-2">
              <Cpu className="w-4 h-4 text-brand" />
              Pola Alamat yang Paling Berpengaruh
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Bagian dari alamat tautan yang paling memengaruhi penilaian sistem.
            </p>
          </div>

          {shap.length === 0 ? (
            <p className="text-sm text-ink-muted">Rincian pola tidak tersedia untuk pemeriksaan ini.</p>
          ) : (
            <div className="space-y-3">
              {shap.map((item) => {
                const isPhish = item.direction === 'phishing'
                const width = Math.max(6, Math.min(100, Math.round(item.weight * 100 * 2.5)))
                return (
                  <div key={item.feature} className="space-y-1">
                    <div className="flex justify-between text-xs gap-2">
                      <span className="text-charcoal font-medium">
                        {item.label}{' '}
                        <span className="font-mono font-normal text-ink-light">({item.value})</span>
                      </span>
                      <span className={`font-medium shrink-0 ${isPhish ? 'text-rose-600' : 'text-[#2E7D31]'}`}>
                        {isPhish ? 'Meningkatkan risiko' : 'Mengurangi risiko'}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isPhish ? 'bg-rose-500' : 'bg-brand'}`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 nex-card p-6 space-y-4">
          <div>
            <h3 className="font-semibold text-charcoal flex items-center gap-2">
              <Globe className="w-4 h-4 text-brand" />
              Informasi Situs
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Detail identitas, usia, dan keamanan koneksi dari alamat yang diperiksa.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <DetailItem icon={Globe} label="Nama Situs Utama" value={details.registered_domain || '-'} />
            <DetailItem icon={Shield} label="Koneksi & Akhiran" value={`${(details.scheme || '-').toUpperCase()} / .${details.tld || '-'}`} />
            <DetailItem
              icon={Info}
              label="Popularitas Situs"
              value={details.tranco_rank ? `Situs populer (#${details.tranco_rank.toLocaleString()})` : 'Bukan situs populer'}
            />
            <DetailItem
              icon={Server}
              label="Status Situs"
              value={
                intel?.enabled
                  ? intel.dns?.resolves
                    ? `Aktif (${intel.dns.ips?.[0] || 'terhubung'})`
                    : 'Tidak aktif / tidak ditemukan'
                  : 'Pemeriksaan lengkap dimatikan'
              }
            />
            <DetailItem
              icon={Info}
              label="Usia Situs"
              value={
                intel?.enabled
                  ? intel.whois?.age_days != null
                    ? `${intel.whois.age_days.toLocaleString()} hari (sejak ${intel.whois.created})`
                    : 'Tidak tersedia'
                  : 'Pemeriksaan lengkap dimatikan'
              }
            />
            <DetailItem
              icon={Lock}
              label="Keamanan Koneksi"
              value={
                intel?.enabled
                  ? intel.ssl?.valid === true
                    ? `Aman & terverifikasi (${intel.ssl.issuer || 'Resmi'})`
                    : intel.ssl?.valid === false
                    ? 'Sertifikat tidak valid'
                    : 'Tidak tersedia'
                  : 'Pemeriksaan lengkap dimatikan'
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
    <div className="p-3 rounded-lg bg-silver border border-slate-200/70 space-y-1">
      <div className="flex items-center gap-1.5 text-ink-light">
        <Icon className="w-3.5 h-3.5 text-brand" />
        <span>{label}</span>
      </div>
      <div className="font-mono text-charcoal font-medium truncate" title={value}>
        {value}
      </div>
    </div>
  )
}
