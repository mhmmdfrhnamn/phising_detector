# LAPORAN AKHIR TUGAS UAS CYBER SECURITY

## Sistem Deteksi URL Phishing Berbasis Hybrid Machine Learning, Heuristic Rules, dan Explainable AI (PhishGuard)

---

## BAB I – PENDAHULUAN

### 1.1 Latar Belakang
Serangan *phishing* merupakan salah satu ancaman siber paling umum yang menargetkan pengguna individu maupun organisasi melalui tautan palsu (*malicious URL*) yang menyerupai situs resmi perbankan, dompet digital, maupun layanan cloud. Metode pertahanan tradisional yang hanya mengandalkan daftar hitam (*blacklist*) sering terlambat mendeteksi domain phishing baru (*zero-day phishing*) yang rata-rata hanya aktif dalam hitungan jam hingga hari.

Oleh karena itu, pendekatan berbasis **Machine Learning (ML)** diperlukan untuk mengenali pola struktural dan leksikal URL phishing secara otomatis. Namun, pendekatan ML murni memiliki kelemahan seperti kurangnya transparansi keputusan (*black-box*) dan potensi *false positive* pada domain populer. Pada proyek UAS ini, dibangun **PhishGuard**, sebuah sistem deteksi URL phishing **hybrid 3 lapisan** yang menggabungkan Machine Learning, aturan heuristik keamanan, dan *Threat Intelligence*, dilengkapi penjelasan **SHAP (SHapley Additive exPlanations)**.

### 1.2 Rumusan Masalah
1. Bagaimana mengekstrak fitur URL yang efektif dan bebas *data leakage* untuk membedakan URL phishing dan legitimate?
2. Algoritma klasifikasi Machine Learning manakah yang memberikan performa terbaik pada dataset URL skala besar?
3. Bagaimana menggabungkan prediksi ML dengan aturan heuristik dan *threat intelligence* serta menyajikan alasan keputusan yang mudah dipahami pengguna?

### 1.3 Tujuan
- Merancang dan mengimplementasikan aplikasi web *full-stack* deteksi URL phishing yang siap digunakan.
- Membandingkan empat algoritma ML (Logistic Regression, Random Forest, XGBoost, LightGBM) dengan evaluasi komprehensif.
- Menyediakan fitur Explainable AI (SHAP), pemindaian massal (batch CSV), riwayat scan, dashboard statistik, REST API, serta ekstensi browser Chrome.

### 1.4 Pengembangan dari Referensi
Mengacu pada referensi dasar *Phishing URL Detection System – Full Stack Project*, alur inti (input URL → ekstraksi fitur → prediksi ML → tampilan hasil) tetap dipertahankan, namun dikembangkan pada aspek:
- Penggabungan dua dataset besar (518.516 URL unik) dengan mitigasi *data leakage*.
- Komparasi 4 algoritma + 5-fold cross-validation.
- Deteksi hybrid (ML + 16 aturan heuristik + DNS/WHOIS/SSL/Safe Browsing).
- Penjelasan SHAP per URL dan antarmuka modern 5 halaman berbasis React + FastAPI.

---

## BAB II – TINJAUAN PUSTAKA

- **Phishing URL:** Teknik rekayasa sosial yang memanipulasi komponen URL (subdomain, typosquatting, punycode, TLD murah, alamat IP, URL shortener) untuk menipu korban.
- **Ekstraksi Fitur Leksikal:** Analisis string URL tanpa mengunduh halaman web (panjang URL, jumlah karakter khusus, entropi Shannon, jarak Levenshtein terhadap nama brand). Kelebihannya adalah cepat dan aman karena tidak mengakses situs berbahaya secara langsung.
- **Gradient Boosted Decision Trees (XGBoost & LightGBM):** Metode *ensemble* berbasis pohon keputusan yang unggul untuk data tabular berdimensi menengah dan mendukung perhitungan TreeSHAP secara eksak.
- **SHAP (SHapley Additive exPlanations):** Metode *explainability* berbasis teori permainan kooperatif yang menghitung kontribusi setiap fitur terhadap hasil prediksi model.

---

## BAB III – METODOLOGI & PERANCANGAN SISTEM

### 3.1 Dataset & Mitigasi Data Leakage
Sistem menggunakan gabungan dua dataset publik:
1. **PhiUSIIL Phishing URL Dataset (UCI, 2024):** 235.795 URL (134.850 legitimate, 100.945 phishing).
2. **Malicious URLs Dataset (Kaggle – `malicious_phish.csv`):** diambil kelas `benign` (sampel 200.000) dan `phishing`.

Penggabungan ini dilakukan karena hasil inspeksi awal menunjukkan 100% URL legitimate pada PhiUSIIL berbentuk homepage (`https://www.<domain>`), sehingga tanpa data *benign* ber-path dari dataset kedua, model akan mengalami *data leakage* dan salah mengklasifikasikan URL sah yang memiliki path. Selain itu, fitur `is_https` dikeluarkan dari input ML (dipindahkan ke lapisan rule) dan prefix `www.` serta scheme dinormalisasi. Setelah pembersihan duplikat dan label konflik, diperoleh **518.516 URL unik** (331.938 legitimate; 186.578 phishing).

![Distribusi Kelas Dataset](images/eda_class_distribution.png)

![Distribusi Panjang URL](images/eda_url_length.png)

![12 TLD Terbanyak pada URL Phishing](images/eda_top_tlds.png)

![Korelasi Fitur dengan Label Phishing](images/eda_feature_correlation.png)

### 3.2 Rekayasa Fitur (43 Fitur ML + 1 Fitur Rule)
Sebanyak 44 fitur diekstrak dari setiap URL pada modul bersama `ml/src/features.py`:
- **Leksikal & Panjang:** `url_length`, `hostname_length`, `path_length`, `query_length`, `num_path_segments`, rasio digit/huruf/karakter spesial, panjang token maksimum & rata-rata, pengulangan karakter berturut-turut.
- **Karakter Khusus:** jumlah `.`, `-`, `_`, `/`, `@`, `?`, `=`, `&`, `%`, `~`, karakter ter-encode `%xx`, alamat email di URL.
- **Entropi & Kebahasaan:** entropi Shannon URL & hostname, rasio vokal domain.
- **Struktur Domain & Keamanan:** jumlah subdomain, panjang domain & TLD, TLD mencurigakan, alamat IP, port tidak standar, punycode (`xn--`), URL shortener, pola redirect `//`, ekstensi file berbahaya.
- **Analisis Brand:** jumlah kata kunci sensitif, deteksi typosquatting & jarak Levenshtein minimum terhadap 50+ brand global & Indonesia (PayPal, Google, BCA, BRI, Mandiri, DANA, OVO, Shopee, Tokopedia, dll.), serta penyalahgunaan brand di subdomain/path.

### 3.3 Arsitektur Sistem Hybrid

```mermaid
flowchart LR
    U["User (Web / Chrome Extension)"] --> FE["Frontend React + Tailwind"]
    FE -->|REST API JSON| BE["Backend FastAPI"]
    BE --> FX["Feature Extractor (44 fitur)"]
    FX --> ML["Lapisan 1: LightGBM + TreeSHAP"]
    FX --> RB["Lapisan 2: 16 Heuristic Rules + Tranco 100k"]
    BE --> TI["Lapisan 3: DNS, WHOIS, SSL, Safe Browsing"]
    ML --> AG["Risk Scorer (0-100)"]
    RB --> AG
    TI --> AG
    AG --> DB[("SQLite Database")]
```

Skor risiko akhir dihitung dari probabilitas ML (0–100) ditambah bobot aturan heuristik dan *threat intelligence*, dibatasi pada rentang 0–100, dengan kategori:
- **0–39:** Aman (`safe`)
- **40–69:** Mencurigakan (`suspicious`)
- **70–100:** Phishing (`phishing`)

---

## BAB IV – IMPLEMENTASI

### 4.1 Teknologi yang Digunakan
- **Machine Learning:** Python 3.14, scikit-learn, XGBoost, LightGBM, SHAP, pandas, tldextract, matplotlib/seaborn.
- **Backend:** FastAPI, Uvicorn, Pydantic, SQLAlchemy, SQLite, python-whois, httpx.
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Recharts, Lucide Icons.
- **Ekstensi & Deployment:** Chrome Extension Manifest V3, Docker & Docker Compose.

### 4.2 Endpoint REST API
| Method | Endpoint | Fungsi |
|---|---|---|
| `POST` | `/api/scan` | Memindai 1 URL dan mengembalikan label, skor, alasan, SHAP, dan detail |
| `POST` | `/api/scan/batch` | Memindai file CSV/TXT hingga 500 URL sekaligus |
| `GET` | `/api/history` | Riwayat scan dengan pencarian, filter label, dan pagination |
| `GET` | `/api/history/export` | Unduh seluruh riwayat scan dalam format CSV |
| `GET` | `/api/stats` | Statistik agregat untuk halaman Dashboard |
| `GET` | `/api/model/info` | Metrik evaluasi, perbandingan model, confusion matrix, dan SHAP global |
| `GET` | `/api/health` | Status kesehatan server dan model aktif |

---

## BAB V – HASIL DAN EVALUASI

### 5.1 Perbandingan Algoritma
Dataset dibagi secara terstratifikasi (berdasarkan label dan sumber) menjadi **70% train (362.961)**, **15% validasi (77.777)**, dan **15% test (77.778)**.

#### Hasil pada Validation Set (77.777 URL)
| Algoritma | Accuracy | Precision | Recall | F1-Score | ROC-AUC | Waktu Latih |
|---|---:|---:|---:|---:|---:|---:|
| Logistic Regression | 73.55% | 63.34% | 62.89% | 63.12% | 77.71% | 2.4s |
| Random Forest | 84.54% | 79.40% | 77.04% | 78.20% | 90.76% | 138.5s |
| XGBoost | 84.57% | 79.71% | 76.62% | 78.14% | 90.84% | 34.8s |
| **LightGBM (Terpilih)** | **84.89%** | **80.30%** | **76.87%** | **78.55%** | **91.03%** | **34.0s** |

#### Hasil Akhir pada Test Set (77.778 URL)
| Algoritma | Accuracy | Precision | Recall | F1-Score | ROC-AUC | PR-AUC |
|---|---:|---:|---:|---:|---:|---:|
| Logistic Regression | 73.56% | 63.33% | 62.96% | 63.15% | 77.64% | 68.40% |
| Random Forest | 84.61% | 79.75% | 76.71% | 78.20% | 90.67% | 87.97% |
| XGBoost | 84.47% | 79.69% | 76.26% | 77.94% | 90.74% | 87.96% |
| **LightGBM** | **84.69%** | **80.05%** | **76.53%** | **78.25%** | **90.96%** | **88.28%** |

**5-Fold Cross-Validation (LightGBM):** Accuracy **83.93% ± 0.18%**, Precision **79.20% ± 0.29%**, Recall **74.79% ± 0.37%**, F1 **76.93% ± 0.27%**, ROC-AUC **89.96% ± 0.13%**. Standar deviasi yang sangat kecil (< 0.4%) menunjukkan model stabil dan tidak *overfitting*.

![Perbandingan Algoritma](images/model_comparison.png)

![Confusion Matrix LightGBM](images/confusion_matrix.png)

![Kurva ROC](images/roc_curve.png)

### 5.2 Analisis Explainable AI (SHAP)
Fitur yang paling berpengaruh secara global (berdasarkan rata-rata `|SHAP|`) adalah:
1. `num_subdomains` (0.514) – situs phishing sering membuat banyak subdomain palsu.
2. `path_length` (0.342) & `url_length` (0.259) – pola panjang path dan URL.
3. `num_hyphens` (0.258) – penggunaan tanda hubung untuk meniru nama layanan.
4. `is_suspicious_tld` (0.210) – penggunaan TLD murah seperti `.xyz`, `.top`, `.tk`.
5. `entropy_hostname` (0.201) – karakter acak pada domain hasil generate otomatis.

![Top 20 Feature Importance SHAP](images/feature_importance.png)

### 5.3 Pengujian Perangkat Lunak
Pengujian otomatis menggunakan `pytest` mencakup 9 unit test ekstraksi fitur dan 4 integration test API (scan tunggal, validasi input, batch CSV, riwayat, statistik, info model). Seluruh **13/13 pengujian lulus**.

---

## BAB VI – KESIMPULAN DAN SARAN

### 6.1 Kesimpulan
1. Sistem **PhishGuard** berhasil dibangun secara *end-to-end* meliputi pipeline Machine Learning, backend FastAPI, frontend React 5 halaman, ekstensi Chrome, dan konfigurasi Docker.
2. **LightGBM** memberikan performa terbaik di antara empat algoritma dengan ROC-AUC **90.96%** dan Accuracy **84.69%** pada test set 77.778 URL tanpa *data leakage*.
3. Pendekatan **hybrid** (ML + aturan typosquatting/brand + Tranco allow-list + WHOIS/DNS/SSL) bersama penjelasan **SHAP** meningkatkan keandalan deteksi sekaligus transparansi bagi pengguna.

### 6.2 Saran Pengembangan
- Menambahkan analisis konten halaman (HTML/DOM & screenshot visual) secara terisolasi (*sandboxed headless browser*) untuk mendeteksi kloning tampilan situs.
- Menjadwalkan *retraining* model berkala menggunakan feed phishing terbaru (OpenPhish / PhishTank).

---

## DAFTAR PUSTAKA
1. Prasad, A., & Chandra, S. (2024). *PhiUSIIL Phishing URL Dataset*. UCI Machine Learning Repository.
2. Siddhartha, M. (2021). *Malicious URLs Dataset*. Kaggle.
3. Ke, G., et al. (2017). *LightGBM: A Highly Efficient Gradient Boosting Decision Tree*. NeurIPS.
4. Lundberg, S. M., & Lee, S. I. (2017). *A Unified Approach to Interpreting Model Predictions (SHAP)*. NeurIPS.
5. Le Pochat, V., et al. (2019). *Tranco: A Research-Oriented Top Sites Ranking Hardened Against Manipulation*. NDSS.
