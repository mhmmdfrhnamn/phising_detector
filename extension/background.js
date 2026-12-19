const API_BASE = 'http://localhost:8000'

async function checkTab(tabId, url) {
  if (!url || !/^https?:\/\//i.test(url)) {
    chrome.action.setBadgeText({ tabId, text: '' })
    return
  }
  try {
    const res = await fetch(`${API_BASE}/api/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, deep_scan: false, source: 'extension' }),
    })
    if (!res.ok) return
    const data = await res.json()
    const color = data.label === 'phishing' ? '#ef4444' : data.label === 'suspicious' ? '#f59e0b' : '#10b981'
    const text = data.label === 'phishing' ? '!' : data.label === 'suspicious' ? '?' : 'OK'
    chrome.action.setBadgeBackgroundColor({ tabId, color })
    chrome.action.setBadgeText({ tabId, text })
  } catch {
    chrome.action.setBadgeText({ tabId, text: '' })
  }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    checkTab(tabId, tab.url)
  }
})
