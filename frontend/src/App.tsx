import { useState } from 'react'
import { Shield, Search, FileSpreadsheet, History, BarChart3, Cpu, BookOpen } from 'lucide-react'
import { ScanPage } from './pages/ScanPage'
import { BatchPage } from './pages/BatchPage'
import { HistoryPage } from './pages/HistoryPage'
import { DashboardPage } from './pages/DashboardPage'
import { ModelInfoPage } from './pages/ModelInfoPage'

type Tab = 'scan' | 'batch' | 'history' | 'dashboard' | 'model'

const NAV: { id: Tab; label: string; Icon: typeof Search }[] = [
  { id: 'scan', label: 'Scan URL', Icon: Search },
  { id: 'batch', label: 'Batch CSV', Icon: FileSpreadsheet },
  { id: 'history', label: 'Riwayat', Icon: History },
  { id: 'dashboard', label: 'Dashboard', Icon: BarChart3 },
  { id: 'model', label: 'Performa Model', Icon: Cpu },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('scan')

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button onClick={() => setTab('scan')} className="flex items-center gap-2.5 text-left">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-white tracking-tight block leading-none">PhishGuard</span>
              <span className="text-[11px] text-slate-400">URL Phishing Detector</span>
            </div>
          </button>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {NAV.map(({ id, label, Icon }) => {
              const active = tab === id
              return (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2 transition whitespace-nowrap ${
                    active
                      ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/35'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              )
            })}
          </nav>

          <a
            href="/docs"
            target="_blank"
            rel="noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-indigo-300 px-3 py-1.5 rounded-lg border border-slate-800 hover:border-indigo-500/40 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            API Docs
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

      <footer className="border-t border-slate-800/70 py-5 text-center text-xs text-slate-500">
        PhishGuard • Tugas UAS Cyber Security • FastAPI + XGBoost/LightGBM + SHAP + React
      </footer>
    </div>
  )
}
