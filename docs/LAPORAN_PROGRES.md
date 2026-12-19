# Laporan Progres Pengerjaan – PhishGuard (Sistem Deteksi URL Phishing)

**Mata Kuliah:** Cyber Security (Tugas UAS)  
**Nama Proyek:** PhishGuard – Hybrid URL Phishing Detection System  
**Tanggal Mulai:** 19 Desember 2026  
**Target Deadline:** Rabu, 23 Desember 2026  

---

## Ringkasan Status Keseluruhan

| Tahap | Deskripsi | Status | Output Utama |
|---|---|---|---|
| 1 | Perancangan Blueprint & Arsitektur | ✅ Selesai | Blueprint sistem, arsitektur, tech stack, desain API |
| 2 | Setup Proyek & Lingkungan | ✅ Selesai | Struktur folder, Git repo, `.venv` Python 3.14, `requirements.txt` |
| 3 | Pengumpulan Dataset & EDA | ✅ Selesai | 518.516 URL bersih (`dataset.csv`), 4 grafik EDA |
| 4 | Feature Engineering | ✅ Selesai | 44 fitur URL di `ml/src/features.py` + 9 unit test |
| 5 | Training, Komparasi & Evaluasi Model | ✅ Selesai | 4 algoritma, 5-fold CV, `model.joblib` (LightGBM), `metrics.json`, 4 grafik evaluasi |
| 6 | Pembangunan Backend FastAPI | ✅ Selesai | Hybrid engine (ML + SHAP + Rules + Intel), SQLite, 9 endpoint API, 4 API test |
| 7 | Pembangunan Frontend React | ✅ Selesai | 5 halaman (Scan, Batch, History, Dashboard, Model Info), build produksi `frontend/dist` |
| 8 | Integrasi, Testing & Fitur Bonus | ✅ Selesai | 13/13 pytest lulus, Chrome Extension Manifest V3, Dockerfile & docker-compose |
| 9 | Dokumentasi & Laporan Akhir | ✅ Selesai | `README.md`, `LAPORAN_PROGRES.md`, `LAPORAN_AKHIR.md` |

---

## Log Progres Detail per Tahap

### Tahap 1 – Perancangan Blueprint
- Menyusun rancangan arsitektur sistem hybrid 3 lapisan (Machine Learning, Rule-based Heuristic, Threat Intelligence).
- Membandingkan rancangan dengan video referensi dosen (*Phishing URL Detection System – Full Stack Project*) dan merancang pengembangan (komparasi 4 algoritma, Explainable AI dengan SHAP, batch scan, dashboard, Chrome extension).

### Tahap 2 – Setup Proyek & Dependensi
- Inisialisasi repositori Git dan struktur folder modular (`ml/`, `backend/`, `frontend/`, `extension/`, `docs/`).
- Pembuatan virtual environment Python 3.14 dan instalasi seluruh pustaka (`scikit-learn`, `xgboost`, `lightgbm`, `shap`, `fastapi`, `uvicorn`, `sqlalchemy`, `tldextract`, `python-whois`, `pytest`, dll.).

### Tahap 3 – Pengumpulan Dataset & Temuan Penting (Data Leakage)
- Mengunduh dataset utama **PhiUSIIL Phishing URL Dataset (UCI, 2024)** berisi 235.795 URL.
- **Kendala yang ditemukan saat inspeksi data:** 100% URL *legitimate* di PhiUSIIL berbentuk homepage (`https://www.<domain>` tanpa path), sedangkan URL phishing banyak memiliki path dan menggunakan `http://`. Jika model dilatih langsung pada PhiUSIIL saja, model akan belajar *shortcut* palsu (menganggap semua URL ber-path adalah phishing).
- **Solusi:**
  1. Menggabungkan PhiUSIIL dengan **Kaggle Malicious URLs Dataset (`malicious_phish.csv`)** yang berisi URL *benign* ber-path nyata.
  2. Menghapus duplikat dan URL dengan label konflik → total **518.516 URL unik** (331.938 legitimate, 186.578 phishing).
  3. Menghapus fitur `is_https` dari input ML (tetap dipakai di lapisan rule) serta menormalisasi `www.` dan scheme saat ekstraksi fitur leksikal.
- Mengunduh **Tranco Top 1M** dan mengekstrak 100.000 domain populer teratas ke `backend/app/data/tranco_top.txt` sebagai sinyal *allow-list*.
- Menjalankan `ml/src/eda.py` dan menghasilkan 4 grafik EDA di `docs/images/`.

### Tahap 4 – Feature Engineering
- Mengimplementasikan 44 fitur URL offline di `ml/src/features.py`: fitur leksikal, entropi Shannon, struktur subdomain/TLD, kata kunci sensitif, deteksi IP/punycode/shortener, dan jarak Levenshtein terhadap 50+ brand global & Indonesia (BCA, BRI, Mandiri, DANA, OVO, GoPay, Shopee, Tokopedia, PayPal, Google, dll.).
- Menulis 9 unit test di `backend/tests/test_features.py` — seluruhnya lulus.

### Tahap 5 – Training & Evaluasi 4 Algoritma ML
- Ekstraksi fitur paralel pada 518.516 URL selesai dalam 111 detik.
- Split terstratifikasi (berdasarkan label dan sumber dataset): 70% train (362.961), 15% validasi (77.777), 15% test (77.778).
- Melatih 4 model: Logistic Regression, Random Forest, XGBoost, dan LightGBM.
- **Hasil:** **LightGBM** menjadi model terbaik dengan Test Accuracy **84.69%**, Precision **80.05%**, Recall **76.53%**, F1 **78.25%**, dan ROC-AUC **90.96%** (5-Fold CV ROC-AUC **89.96% ± 0.13%**).
- Menghasilkan grafik Confusion Matrix, ROC Curve, Perbandingan Algoritma, dan Top-20 SHAP Feature Importance.

### Tahap 6 – Backend FastAPI (Hybrid Engine)
- Membangun 4 layanan utama:
  - `predictor.py`: memuat model LightGBM + menghitung kontribusi lokal TreeSHAP per URL.
  - `rules.py`: 16 aturan heuristik keamanan + pengecekan platform publik (UGC seperti `github.io`, `netlify.app`, `sites.google.com` yang tidak diberi bonus *trusted*).
  - `intel.py`: pemeriksaan paralel DNS, WHOIS umur domain, sertifikat SSL, dan Google Safe Browsing (opsional) dengan timeout ketat agar tidak memblokir respons.
  - `scorer.py`: menggabungkan skor 3 lapisan menjadi skor risiko 0–100 dan label (`safe` / `suspicious` / `phishing`).
- Membangun database SQLite (`scans`) dan 9 endpoint REST API + Swagger UI.

### Tahap 7 – Frontend React + TypeScript + Tailwind
- Menginstal dependensi (`react`, `recharts`, `lucide-react`, `tailwindcss`) dan membangun 5 halaman interaktif bergaya *dark cybersecurity*:
  1. **Scan URL:** input URL, contoh cepat, toggle Deep Scan, gauge skor risiko, daftar alasan, bar chart SHAP lokal, dan detail WHOIS/DNS/SSL.
  2. **Batch CSV:** upload CSV/TXT hingga 500 URL, ringkasan hasil, tabel, dan export CSV.
  3. **Riwayat:** pencarian, filter status, pagination, modal detail, export CSV.
  4. **Dashboard:** KPI, grafik tren 14 hari, pie chart status, bar chart TLD berbahaya, ancaman terbaru.
  5. **Performa Model:** metrik test & CV, tabel + chart perbandingan 4 algoritma, confusion matrix, SHAP global, dan galeri grafik laporan.
- Production build (`tsc -b && vite build`) berhasil tanpa error dan langsung dilayani oleh FastAPI di port 8000.

### Tahap 8 – Testing & Fitur Bonus
- Menjalankan `pytest backend/tests -v`: **13/13 pengujian lulus** (9 unit test fitur + 4 integration test API).
- Membangun **Chrome Extension (Manifest V3)** di `extension/` yang menampilkan badge status otomatis pada tab aktif dan popup analisis.
- Menambahkan **Dockerfile**, **docker-compose.yml**, dan `.env.example` untuk deployment sekali jalan.

### Tahap 9 – Dokumentasi & Laporan
- Menyalin seluruh grafik evaluasi & EDA ke `docs/images/`.
- Menyusun `README.md`, `docs/LAPORAN_PROGRES.md`, dan `docs/LAPORAN_AKHIR.md`.
