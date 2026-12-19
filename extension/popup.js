const API_BASE = 'http://localhost:8000'
const LABELS = { safe: 'AMAN', suspicious: 'MENCURIGAKAN', phishing: 'PHISHING' }

async function run() {
  const urlEl = document.getElementById('url')
  const resEl = document.getElementById('result')
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const url = tab?.url || ''
  urlEl.textContent = url || 'Tidak ada URL'

  if (!/^https?:\/\//i.test(url)) {
    resEl.textContent = 'Halaman internal browser tidak perlu dipindai.'
    return
  }

  try {
    const r = await fetch(`${API_BASE}/api/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, deep_scan: false, source: 'extension' }),
    })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const data = await r.json()
    const topReasons = (data.reasons || []).slice(0, 4).map((x) => `<li>${x.description}</li>`).join('')
    resEl.innerHTML = `
      <span class="badge ${data.label}">${LABELS[data.label] || data.label}</span>
      <div class="score">${data.risk_score}/100</div>
      <div style="font-size:11px;color:#94a3b8">Probabilitas ML: ${(data.ml_probability * 100).toFixed(1)}%</div>
      <ul class="reasons">${topReasons}</ul>
    `
  } catch (e) {
    resEl.innerHTML = `<div style="color:#f87171;font-size:12px">Gagal terhubung ke server PhishGuard (${API_BASE}). Pastikan backend sedang berjalan.</div>`
  }
}

run()
