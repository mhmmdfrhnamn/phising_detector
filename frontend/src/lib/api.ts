export type Label = 'safe' | 'suspicious' | 'phishing'

export interface Reason {
  source: 'ml' | 'rule' | 'intel'
  code: string
  description: string
  impact: number
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical'
}

export interface ShapItem {
  feature: string
  label: string
  value: string
  shap: number
  weight: number
  direction: 'phishing' | 'legitimate'
}

export interface ScanResult {
  id: number | null
  url: string
  normalized_url: string
  domain: string
  label: Label
  risk_score: number
  ml_probability: number
  reasons: Reason[]
  details: {
    scheme?: string
    host?: string
    subdomain?: string
    domain?: string
    registered_domain?: string
    tld?: string
    port?: number | null
    path?: string
    query?: string
    tranco_rank?: number | null
    official_brand?: string | null
    closest_brand?: string | null
    ugc_platform?: boolean
    ml?: {
      model: string
      probability: number
      explanation: ShapItem[]
    }
    intel?: {
      enabled: boolean
      dns?: { resolves?: boolean; ips?: string[]; error?: string }
      whois?: { registrar?: string; created?: string; expires?: string; age_days?: number; country?: string; error?: string }
      ssl?: { valid?: boolean | null; issuer?: string; valid_from?: string; valid_until?: string; cert_age_days?: number; error?: string }
      safe_browsing?: { listed?: boolean; threats?: string[]; error?: string }
    }
    score_breakdown?: {
      ml: number
      rules: number
      intel: number
      raw_total: number
      override: string | null
    }
  }
  scanned_at: string
  elapsed_ms: number
}

export interface BatchResult {
  total: number
  summary: Record<Label, number>
  results: ScanResult[]
}

export interface HistoryItem {
  id: number
  url: string
  domain: string
  label: Label
  risk_score: number
  ml_probability: number
  source: string
  created_at: string
}

export interface HistoryPage {
  total: number
  page: number
  page_size: number
  items: HistoryItem[]
}

export interface StatsData {
  total_scans: number
  by_label: Record<Label, number>
  average_risk: number
  timeline: { date: string; safe: number; suspicious: number; phishing: number }[]
  top_tlds: { tld: string; count: number }[]
  top_reasons: { code: string; count: number }[]
  latest_threats: { id: number; url: string; label: Label; risk_score: number; created_at: string }[]
}

export interface ModelInfo {
  model_name: string
  feature_count: number
  best_model?: string
  trained_at?: string
  dataset?: {
    total: number
    phishing: number
    legitimate: number
    train: number
    validation: number
    test: number
    sources: Record<string, number>
  }
  comparison_validation?: {
    model: string
    accuracy: number
    precision: number
    recall: number
    f1: number
    roc_auc: number
    pr_auc: number
    fpr: number
    train_time_s: number
    inference_ms_per_url: number
  }[]
  test_metrics?: Record<string, number>
  cross_validation?: Record<string, { mean: number; std: number }>
  confusion_matrix?: { labels: string[]; matrix: number[][] }
  roc_curve?: Record<string, { fpr: number; tpr: number }[]>
  feature_importance?: { feature: string; importance: number }[]
  figures?: string[]
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try {
      const data = await res.json()
      msg = data.detail || msg
    } catch {
      // ignore
    }
    throw new Error(msg)
  }
  return res.json()
}

export const api = {
  scan: (url: string, deep_scan: boolean) =>
    request<ScanResult>('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, deep_scan, source: 'web' }),
    }),

  scanBatch: (file: File, deep_scan: boolean) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<BatchResult>(`/api/scan/batch?deep_scan=${deep_scan}`, {
      method: 'POST',
      body: fd,
    })
  },

  history: (params: { page?: number; page_size?: number; label?: string; q?: string }) => {
    const sp = new URLSearchParams()
    if (params.page) sp.set('page', String(params.page))
    if (params.page_size) sp.set('page_size', String(params.page_size))
    if (params.label) sp.set('label', params.label)
    if (params.q) sp.set('q', params.q)
    return request<HistoryPage>(`/api/history?${sp.toString()}`)
  },

  historyDetail: (id: number) => request<ScanResult>(`/api/history/${id}`),

  clearHistory: () => request<{ deleted: number }>('/api/history', { method: 'DELETE' }),

  stats: () => request<StatsData>('/api/stats'),

  modelInfo: () => request<ModelInfo>('/api/model/info'),
}
