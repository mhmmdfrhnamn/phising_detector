import type { Label } from '../lib/api'

interface Props {
  score: number
  label: Label
}

const COLORS: Record<Label, { stroke: string; text: string }> = {
  safe: { stroke: '#4CAF4F', text: 'text-[#2E7D31]' },
  suspicious: { stroke: '#F59E0B', text: 'text-amber-600' },
  phishing: { stroke: '#E53835', text: 'text-rose-600' },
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
          stroke="#E5EAF0"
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
          style={{ transition: 'stroke-dasharray 0.7s ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
        <span className={`text-4xl font-bold tracking-tight ${palette.text}`}>{clamped}</span>
        <span className="text-[11px] uppercase tracking-wider text-ink-light font-medium mt-0.5">Tingkat Risiko</span>
      </div>
    </div>
  )
}
