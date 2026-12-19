import type { Label } from '../lib/api'

interface Props {
  score: number
  label: Label
}

const COLORS: Record<Label, { stroke: string; text: string; glow: string }> = {
  safe: { stroke: '#10b981', text: 'text-emerald-400', glow: 'drop-shadow(0 0 12px rgba(16,185,129,0.45))' },
  suspicious: { stroke: '#f59e0b', text: 'text-amber-400', glow: 'drop-shadow(0 0 12px rgba(245,158,11,0.45))' },
  phishing: { stroke: '#ef4444', text: 'text-rose-400', glow: 'drop-shadow(0 0 12px rgba(239,68,68,0.5))' },
}

export function RiskGauge({ score, label }: Props) {
  const clamped = Math.max(0, Math.min(100, score))
  const r = 64
  const c = 2 * Math.PI * r
  const arc = c * 0.75
  const filled = (clamped / 100) * arc
  const palette = COLORS[label]

  return (
    <div className="relative flex flex-col items-center justify-center w-44 h-44 mx-auto">
      <svg viewBox="0 0 160 160" className="w-full h-full -rotate-[225deg]">
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke="#1e293b"
          strokeWidth="12"
          strokeDasharray={`${arc} ${c}`}
          strokeLinecap="round"
        />
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke={palette.stroke}
          strokeWidth="12"
          strokeDasharray={`${filled} ${c}`}
          strokeLinecap="round"
          style={{ filter: palette.glow, transition: 'stroke-dasharray 0.7s ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
        <span className={`text-4xl font-bold tracking-tight ${palette.text}`}>{clamped}</span>
        <span className="text-xs uppercase tracking-widest text-slate-400 mt-0.5">Skor Risiko</span>
      </div>
    </div>
  )
}
