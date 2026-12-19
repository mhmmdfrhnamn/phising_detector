# 🛡 PhishGuard – Sistem Deteksi URL Phishing

Sistem deteksi URL phishing berbasis **Hybrid AI** (Machine Learning + Rule-based Heuristic + Threat Intelligence) dengan Explainable AI (**SHAP**), dibangun untuk tugas Ujian Akhir Semester mata kuliah **Cyber Security**.

---

## Fitur Utama

- **Deteksi Hybrid 3 Lapisan:**
  1. **Machine Learning (LightGBM)** – dilatih pada **518.516 URL unik** (gabungan PhiUSIIL UCI 2024 + Kaggle Malicious URLs) menggunakan 43 fitur leksikal & struktur URL.
  2. **Rule-based Heuristic** – deteksi alamat IP, typosquatting brand (Levenshtein), penyalahgunaan nama brand di subdomain/path, punycode/IDN, TLD mencurigakan, URL shortener, dan allow-list Tranco Top 100k.
  3. **Threat Intelligence (Deep Scan)** – cek DNS, umur domain via WHOIS, validitas sertifikat SSL, serta integrasi opsional Google Safe Browsing v4 API.
- **Explainable AI (SHAP):** menjelaskan secara transparan fitur apa saja yang meningkatkan atau menurunkan skor risiko pada setiap URL.
- **5 Halaman Web Modern (React + Tailwind):** Scan Tunggal, Batch Scan CSV/TXT, Riwayat Scan (SQLite), Dashboard Statistik, dan Halaman Performa Model.
- **REST API + Swagger Docs:** tersedia di `/docs`.
- **Bonus:** Chrome Extension (Manifest V3) & Docker (`docker-compose.yml`).

---

## Struktur Proyek

```
Phising_detector/
├── ml/
│   ├── data/                # dataset mentah & terproses
│   ├── src/
│   │   ├── features.py      # 44 fitur URL (shared antara ML & backend)
│   │   ├── prepare_data.py  # penggabungan & pembersihan dataset
│   │   ├── eda.py           # eksplorasi data & grafik EDA
│   │   ├── train.py         # training 4 algoritma, 5-fold CV, evaluasi, SHAP
│   │   └── build_allowlist.py
│   ├── models/              # model.joblib & metrics.json
│   └── reports/figures/     # grafik evaluasi & EDA
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI entry point (melayani API + UI)
│   │   ├── api/routes.py    # REST endpoints
│   │   ├── core/            # config & SQLite database
│   │   ├── models/          # SQLAlchemy & Pydantic schemas
│   │   └── services/        # predictor (SHAP), rules, intel, scorer
│   └── tests/               # pytest unit & API tests
├── frontend/                # React + Vite + TypeScript + Tailwind CSS
├── extension/               # Chrome Extension Manifest V3
├── docs/
│   ├── LAPORAN_PROGRES.md   # Laporan progres pengerjaan
│   ├── LAPORAN_AKHIR.md     # Laporan akhir akademik UAS
│   └── images/              # Grafik EDA & evaluasi
├── Dockerfile
├── docker-compose.yml
└── requirements.txt
```

---

## Cara Menjalankan

### 1. Menjalankan Secara Lokal (Satu Perintah)

Pastikan virtual environment sudah aktif dan `frontend/dist` sudah ter-build:

```powershell
# Jalankan backend (otomatis melayani frontend di http://localhost:8000)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

Buka di browser:

- **Aplikasi Web:** `http://localhost:8000`
- **Swagger API Docs:** `http://localhost:8000/docs`

### 2. Mode Pengembangan (Frontend Hot-Reload)

```powershell
# Terminal 1 – Backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload --port 8000

# Terminal 2 – Frontend
npm --prefix frontend run dev
```

### 3. Menjalankan dengan Docker

```bash
cp .env.example .env
docker compose up --build
```

### 4. Memasang Chrome Extension

1. Buka Chrome → `chrome://extensions/`
2. Aktifkan **Developer mode** (kanan atas)
3. Klik **Load unpacked** → pilih folder `extension/`
4. Pastikan backend PhishGuard berjalan di `http://localhost:8000`.

### 5. Menjalankan Pengujian (Testing)

```powershell
.\.venv\Scripts\python.exe -m pytest backend/tests -v
```

---

## Ringkasan Performa Model (Test Set – 77.778 URL)

| Algoritma               |   Accuracy |  Precision |     Recall |   F1-Score |    ROC-AUC |
| ----------------------- | ---------: | ---------: | ---------: | ---------: | ---------: |
| Logistic Regression     |     73.56% |     63.33% |     62.96% |     63.15% |     77.64% |
| Random Forest           |     84.61% |     79.75% |     76.71% |     78.20% |     90.67% |
| XGBoost                 |     84.47% |     79.69% |     76.26% |     77.94% |     90.74% |
| **LightGBM (Terpilih)** | **84.69%** | **80.05%** | **76.53%** | **78.25%** | **90.96%** |

_(5-Fold Cross-Validation LightGBM: Accuracy 83.93% ± 0.18%, F1 76.93% ± 0.27%, ROC-AUC 89.96% ± 0.13%.)_
