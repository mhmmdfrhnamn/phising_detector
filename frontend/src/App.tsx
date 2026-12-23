import { useState } from 'react'
import { Search, FileSpreadsheet, History, BarChart3, Cpu, ArrowRight } from 'lucide-react'
import { Logo } from './components/Logo'
import { ScanPage } from './pages/ScanPage'
import { BatchPage } from './pages/BatchPage'
import { HistoryPage } from './pages/HistoryPage'
import { DashboardPage } from './pages/DashboardPage'
import { ModelInfoPage } from './pages/ModelInfoPage'

type Tab = 'scan' | 'batch' | 'history' | 'dashboard' | 'model'

const NAV: { id: Tab; label: string; Icon: typeof Search }[] = [
  { id: 'scan', label: 'Cek Link', Icon: Search },
  { id: 'batch', label: 'Cek Banyak Link', Icon: FileSpreadsheet },
  { id: 'history', label: 'Riwayat', Icon: History },
  { id: 'dashboard', label: 'Ringkasan', Icon: BarChart3 },
  { id: 'model', label: 'Info Sistem', Icon: Cpu },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('scan')

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button onClick={() => setTab('scan')} className="flex items-center text-left">
            <Logo variant="light" size="md" />
          </button>

          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {NAV.map(({ id, label, Icon }) => {
              const active = tab === id
              return (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`px-3 py-2 rounded-md text-xs sm:text-sm font-medium flex items-center gap-1.5 transition whitespace-nowrap ${
                    active
                      ? 'text-brand bg-brand-tint/70'
                      : 'text-[#18191F] hover:text-brand hover:bg-silver'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-brand' : 'text-ink-light'}`} />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              )
            })}
          </nav>

          <a
            href="/docs"
            target="_blank"
            rel="noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 text-xs sm:text-sm px-4 py-2 nex-btn-primary"
          >
            Untuk Developer
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {tab === 'scan' && <ScanPage />}
        {tab === 'batch' && <BatchPage />}
        {tab === 'history' && <HistoryPage />}
        {tab === 'dashboard' && <DashboardPage />}
        {tab === 'model' && <ModelInfoPage />}
      </main>

      <footer className="bg-charcoal text-slate-300 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <Logo variant="dark" size="sm" />
            <p className="text-xs text-slate-400">
              Bantu cek keamanan tautan sebelum Anda klik • Tugas UAS Cyber Security
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-300">
            {NAV.map(({ id, label }) => (
              <button key={id} onClick={() => setTab(id)} className="hover:text-brand transition">
                {label}
              </button>
            ))}
            <a href="/docs" target="_blank" rel="noreferrer" className="hover:text-brand transition">
              Dokumentasi API
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
