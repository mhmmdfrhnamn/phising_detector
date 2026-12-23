# LAPORAN AKHIR TUGAS UAS CYBER SECURITY

## PhishGuard: Sistem Deteksi URL Phishing Berbasis Hybrid Machine Learning, Heuristic Rules, dan Explainable AI

---

## BAB I – PENDAHULUAN

### 1.1 Latar Belakang
*Phishing* merupakan salah satu ancaman siber paling umum yang memanfaatkan tautan palsu untuk mencuri data sensitif pengguna. Pertahanan berbasis daftar hitam (*blacklist*) sering terlambat mendeteksi domain phishing baru (*zero-day phishing*). Oleh karena itu, dibangun **PhishGuard**, sebuah sistem deteksi URL phishing berbasis **Machine Learning** yang diperkuat aturan keamanan (*heuristic rules*) dan pengecekan jaringan (*threat intelligence*).

### 1.2 Tujuan & Pengembangan dari Referensi
Mengikuti alur dasar referensi (*input URL → ekstraksi fitur → model ML → hasil*), sistem ini dikembangkan agar lebih realistis dan siap pakai melalui:
- Dataset gabungan skala besar (**518.516 URL unik**) dengan mitigasi *data leakage*.
- Perbandingan **4 algoritma ML** + 5-Fold Cross-Validation.
- Deteksi **3 lapis** (*Defense-in-Depth*): ML + 16 aturan keamanan + DNS/WHOIS/SSL.
- Penjelasan alasan deteksi (**SHAP**) dengan antarmuka minimalis yang mudah dipahami pengguna awam.

---

## BAB II – METODOLOGI & ARSITEKTUR SISTEM

### 2.1 Dataset & Mitigasi Data Leakage
Sistem menggabungkan **PhiUSIIL Phishing URL Dataset (UCI, 2024)** dan **Malicious URLs Dataset (Kaggle)** karena seluruh URL aman pada PhiUSIIL berbentuk homepage (`https://www.<domain>`). Setelah pembersihan duplikat dan konflik label, diperoleh **518.516 URL unik** (331.938 aman; 186.578 phishing), dibagi menjadi **70% train (362.961)**, **15% validasi (77.777)**, dan **15% test (77.778)**.

![Distribusi Kelas Dataset](images/eda_class_distribution.png)

![Korelasi Fitur dengan Label Phishing](images/eda_feature_correlation.png)

### 2.2 Arsitektur Pertahanan 3 Lapis

```mermaid
flowchart LR
    U["User (Web / Chrome Extension)"] --> FE["Frontend React + Tailwind"]
    FE -->|REST API| BE["Backend FastAPI"]
    BE --> FX["Feature Extractor (44 fitur)"]
    FX --> ML["Lapisan 1: LightGBM + TreeSHAP"]
    FX --> RB["Lapisan 2: 16 Heuristic Rules + Tranco 100k"]
    BE --> TI["Lapisan 3: DNS, WHOIS, SSL, Safe Browsing"]
    ML --> AG["Risk Scorer (0-100)"]
    RB --> AG
    TI --> AG
    AG --> DB[("SQLite")]
```

- **Lapisan 1 (Machine Learning):** 43 fitur statis URL (panjang, entropi, subdomain, TLD, kata kunci, jarak Levenshtein ke 50+ brand global & Indonesia) dianalisis tanpa membuka situsnya sehingga aman dari malware.
- **Lapisan 2 (Heuristic Rules):** mendeteksi IP address, *punycode*, *typosquatting*, penyalahgunaan brand, URL shortener, serta melindungi domain populer (Tranco Top 100k) kecuali platform publik seperti `github.io` / `sites.google.com`.
- **Lapisan 3 (Threat Intelligence):** memeriksa resolusi DNS, usia domain (WHOIS), validitas SSL, dan opsi Google Safe Browsing.
- **Skor Risiko Akhir (0–100):** `0–39` **Aman**, `40–69` **Mencurigakan**, `70–100` **Phishing**.

---

## BAB III – IMPLEMENTASI

### 3.1 Tech Stack
- **Machine Learning:** Python 3.14, scikit-learn, XGBoost, LightGBM, SHAP, pandas, tldextract.
- **Backend:** FastAPI, Uvicorn, SQLAlchemy, SQLite, python-whois, httpx.
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts.
- **Tambahan:** Chrome Extension (Manifest V3) dan Docker (`Dockerfile`, `docker-compose.yml`).

### 3.2 Fitur Utama Aplikasi
1. **Cek Link:** pemeriksaan 1 URL dengan gauge risiko, kotak saran singkat, daftar alasan, grafik pola paling berpengaruh (SHAP), dan info situs.
2. **Cek Banyak Link (Batch CSV):** pemindaian hingga 500 URL sekaligus + export hasil CSV.
3. **Riwayat & Ringkasan (Dashboard):** riwayat tersimpan di SQLite, grafik tren 14 hari, distribusi status, dan TLD berbahaya.
4. **Info Sistem & REST API:** tampilan metrik evaluasi model dan dokumentasi Swagger di `/docs`.
5. **Desain Ramah Pengguna:** tema minimalis terang, logo kustom PhishGuard, dan bahasa non-teknis agar langsung dipahami pengguna awam.

---

## BAB IV – HASIL DAN EVALUASI

### 4.1 Perbandingan 4 Algoritma (Test Set – 77.778 URL)

| Algoritma | Accuracy | Precision | Recall | F1-Score | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Logistic Regression | 73.56% | 63.33% | 62.96% | 63.15% | 77.64% |
| Random Forest | 84.61% | 79.75% | 76.71% | 78.20% | 90.67% |
| XGBoost | 84.47% | 79.69% | 76.26% | 77.94% | 90.74% |
| **LightGBM (Terpilih)** | **84.69%** | **80.05%** | **76.53%** | **78.25%** | **90.96%** |

**Uji Stabilitas (5-Fold CV LightGBM):** Accuracy **83.93% ± 0.18%**, F1 **76.93% ± 0.27%**, ROC-AUC **89.96% ± 0.13%** (stabil dan tidak *overfitting*).

![Perbandingan Algoritma](images/model_comparison.png)

![Confusion Matrix LightGBM](images/confusion_matrix.png)

![Kurva ROC](images/roc_curve.png)

### 4.2 Fitur Paling Berpengaruh (SHAP) & Pengujian
Berdasarkan nilai rata-rata `|SHAP|`, fitur paling dominan adalah `num_subdomains`, `path_length`, `url_length`, `num_hyphens`, `is_suspicious_tld`, dan `entropy_hostname`.

![Top 20 Feature Importance SHAP](images/feature_importance.png)

Pengujian otomatis menggunakan `pytest` mencakup 9 unit test ekstraksi fitur dan 4 integration test API, dengan hasil **13/13 lulus**.

---

## BAB V – KESIMPULAN DAN SARAN

1. **PhishGuard** berhasil dibangun secara *full-stack* dengan deteksi hybrid 3 lapis, antarmuka ramah pengguna, Chrome Extension, dan pengujian otomatis.
2. **LightGBM** menjadi model terbaik dengan ROC-AUC **90.96%** dan Accuracy **84.69%** pada test set bebas *data leakage*, diperkuat aturan heuristik dan penjelasan SHAP.
3. **Saran pengembangan:** menambahkan analisis konten halaman (HTML/DOM) secara terisolasi (*sandboxed browser*) dan *retraining* berkala menggunakan feed phishing terbaru.

---

## DAFTAR PUSTAKA
1. Prasad, A., & Chandra, S. (2024). *PhiUSIIL Phishing URL Dataset*. UCI ML Repository.
2. Siddhartha, M. (2021). *Malicious URLs Dataset*. Kaggle.
3. Ke, G., et al. (2017). *LightGBM: A Highly Efficient Gradient Boosting Decision Tree*. NeurIPS.
4. Lundberg, S. M., & Lee, S. I. (2017). *A Unified Approach to Interpreting Model Predictions (SHAP)*. NeurIPS.
5. Le Pochat, V., et al. (2019). *Tranco: A Research-Oriented Top Sites Ranking Hardened Against Manipulation*. NDSS.
