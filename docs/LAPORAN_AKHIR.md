# Laporan Proyek UAS – PhishGuard (Pendeteksi Link Phishing)

**Mata Kuliah:** Cyber Security  
**Tugas:** Opsi 2 – Pembuatan Sistem Deteksi URL Phishing  
**Repository GitHub:** https://github.com/mhmmdfrhnamn/phising_detector  

**Anggota Kelompok:**
1. Muhammad Farhan Amien (2023020100042)
2. M Erico Febriyan (2023020100055)
3. Ach. Dani (2023020100074)
4. Rafendi (2023020100014)

---

## 1. Ringkasan Proyek

**PhishGuard** adalah aplikasi web untuk memeriksa apakah sebuah link **Aman**, **Mencurigakan**, atau **Phishing** sebelum dibuka. Sistem ini tidak hanya memberi label hasil, tetapi juga menampilkan **skor risiko (0–100)**, **alasan penilaian**, dan **saran tindakan** dengan bahasa yang mudah dipahami pengguna awam.

---

## 2. Apa Saja yang Dikerjakan

- **Pengolahan Data:** menggabungkan 2 dataset publik (PhiUSIIL UCI 2024 + Kaggle Malicious URLs) dan membersihkannya hingga diperoleh **518.516 link unik** (331.938 aman, 186.578 phishing) agar model tidak bias terhadap format `https://www.`.
- **Ekstraksi 44 Ciri Link:** membaca panjang link, jumlah subdomain, tanda hubung, akhiran situs (TLD), kata kunci sensitif, alamat IP, link pemendek, hingga deteksi tiruan 50+ merek/bank terkenal (PayPal, Google, BCA, BRI, Mandiri, DANA, OVO, Shopee, dll.).
- **Pelatihan 4 Metode AI:** membandingkan Logistic Regression, Random Forest, XGBoost, dan LightGBM, lalu memilih model terbaik (**LightGBM**).
- **Server & Database (FastAPI + SQLite):** menggabungkan hasil AI, 16 aturan keamanan, dan pengecekan info situs (DNS, usia situs, keamanan SSL), serta menyimpan riwayat pemeriksaan.
- **Tampilan Web 5 Halaman (React + Tailwind):** *Cek Link*, *Cek Banyak Link (CSV/TXT hingga 500 link)*, *Riwayat*, *Ringkasan (grafik)*, dan *Info Sistem*, dengan desain minimalis terang dan logo khusus PhishGuard.
- **Fitur Tambahan:** Ekstensi browser **Chrome** untuk mengecek situs yang sedang dibuka, dokumentasi API (`/docs`), dan konfigurasi **Docker**.

---

## 3. Cara Kerja Sistem

```mermaid
flowchart LR
    U["Pengguna (Web / Ekstensi Chrome)"] --> FE["Tampilan Web (React)"]
    FE --> BE["Server Utama (FastAPI)"]
    BE --> FX["Pembaca 44 Ciri Link"]
    FX --> ML["Lapis 1: AI (LightGBM + SHAP)"]
    FX --> RB["Lapis 2: 16 Aturan Keamanan"]
    BE --> TI["Lapis 3: Cek Info Situs (DNS, Usia, SSL)"]
    ML --> AG["Penghitung Skor Risiko (0-100)"]
    RB --> AG
    TI --> AG
    AG --> DB[("Database Riwayat")]
```

1. **Lapis 1 – AI (LightGBM + SHAP):** menilai pola alamat link tanpa membuka halamannya (aman dari malware) dan menampilkan ciri link yang paling memengaruhi hasil.
2. **Lapis 2 – Aturan Keamanan:** menangkap pola penipuan yang jelas (alamat IP, situs tiruan bank/merek, link pemendek) serta mengecek daftar 100.000 situs populer dunia.
3. **Lapis 3 – Cek Info Situs:** memeriksa apakah situs aktif, usia domain, dan keaslian sertifikat SSL.
4. **Kategori Hasil:** `0–39` **Aman**, `40–69` **Mencurigakan**, `70–100` **Phishing**.

---

## 4. Hasil Pengujian

### A. Perbandingan 4 Metode AI (77.778 Link Uji)

| Metode AI | Accuracy | Precision | Recall | F1-Score | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Logistic Regression | 73.56% | 63.33% | 62.96% | 63.15% | 77.64% |
| Random Forest | 84.61% | 79.75% | 76.71% | 78.20% | 90.67% |
| XGBoost | 84.47% | 79.69% | 76.26% | 77.94% | 90.74% |
| **LightGBM (Dipilih)** | **84.69%** | **80.05%** | **76.53%** | **78.25%** | **90.96%** |

Pada uji kestabilan 5 kali lipat (*5-Fold CV*), LightGBM memperoleh rata-rata akurasi **83,93% (±0,18%)** dan ROC-AUC **89,96% (±0,13%)**.

![Perbandingan 4 Metode AI](images/model_comparison.png)

![Ringkasan Tebakan Benar vs Salah (Confusion Matrix)](images/confusion_matrix.png)

![Ciri Alamat Paling Berpengaruh (SHAP)](images/feature_importance.png)

### B. Pengujian Fungsi Sistem (`pytest`)
Dilakukan **13 pengujian otomatis** (9 pengujian pembacaan ciri link dan 4 pengujian API server termasuk cek tunggal, batch CSV, riwayat, statistik, dan info sistem). Hasilnya **13/13 lulus tanpa error**.

---

## 5. Cara Menjalankan Aplikasi

1. Jalankan server dari folder proyek:
   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
   ```
2. Buka di browser: `http://127.0.0.1:8000` (dokumentasi API tersedia di `http://127.0.0.1:8000/docs`).
3. *(Opsional)* Ekstensi Chrome dapat dipasang melalui `chrome://extensions` → aktifkan *Developer mode* → *Load unpacked* → pilih folder `extension/`.
