import { ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react'
import type { Label } from '../lib/api'

const STYLES: Record<Label, { cls: string; text: string; Icon: typeof ShieldCheck }> = {
  safe: {
    cls: 'bg-[#E8F5E9] text-[#2E7D31] border-[#C8E6C9]',
    text: 'AMAN',
    Icon: ShieldCheck,
  },
  suspicious: {
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
    text: 'MENCURIGAKAN',
    Icon: AlertTriangle,
  },
  phishing: {
    cls: 'bg-rose-50 text-rose-700 border-rose-200',
    text: 'PHISHING',
    Icon: ShieldAlert,
  },
}

export function LabelBadge({ label, size = 'sm' }: { label: Label; size?: 'sm' | 'lg' }) {
  const { cls, text, Icon } = STYLES[label]
  return (
    <span
      className={`inline-flex items-center gap-1.5 border rounded-full font-semibold tracking-wide ${cls} ${
        size === 'lg' ? 'px-4 py-1.5 text-sm' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      <Icon className={size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      {text}
    </span>
  )
}
