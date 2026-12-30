# Laporan Proyek UAS – PhishGuard (Pendeteksi Link Phishing)

**Mata Kuliah:** Cyber Security (TI-7C&D)  
**Kelompok:** Kelompok 2  
**Tugas:** Opsi 2 – Sistem Deteksi URL Phishing  
**Periode Pengerjaan:** 19 – 30 Desember 2026  
**Repository GitHub:** https://github.com/mhmmdfrhnamn/phising_detector  

**Anggota Kelompok 2:**
1. Ach. Taufik (2023020100010)
2. Ach. Deny Ghasmal Fuadi (2023020100029)
3. M. Farhan Amien (2023020100042)
4. Rafendi (2023020100114)
5. M. Erico Febrian (2023020100055)
6. Ach. Dani (2023020100074)
7. Amir Rozy (2023020100072)
8. Zaiful Bahri (2023020100080)
9. Imron

---

## 1. Ringkasan Proyek

**PhishGuard** adalah aplikasi web untuk memeriksa apakah sebuah link **Aman**, **Mencurigakan**, atau **Phishing** sebelum diklik. Selain memberi status, sistem ini menampilkan **skor risiko (0–100)**, **alasan penilaian**, dan **saran tindakan** dengan bahasa sehari-hari yang mudah dipahami pengguna awam.

Proyek ini mengikuti alur dasar dari video referensi (*input URL → ekstraksi ciri → prediksi AI → hasil*), lalu dikembangkan dengan **deteksi 3 lapis**, **perbandingan 4 metode AI**, **tampilan web 5 halaman**, serta **ekstensi browser Chrome**.

---

## 2. Proses & Tahapan Pembuatan Proyek

| Tahap | Tanggal | Kegiatan Utama | Hasil / Output | Status |
|---|---|---|---|---|
| 1 | 19 Des | Perancangan sistem & setup proyek | Rancangan deteksi 3 lapis, struktur folder, Git, Python venv | Selesai |
| 2 | 19 Des | Pengumpulan & pembersihan data | 518.516 link unik (gabungan PhiUSIIL 2024 + Kaggle) + grafik EDA | Selesai |
| 3 | 19 Des | Pembuatan ekstraktor 44 ciri link | Modul pembaca ciri URL offline + 9 pengujian otomatis lulus | Selesai |
| 4 | 19 Des | Pelatihan & perbandingan 4 model AI | LightGBM terbaik (Accuracy 84,69%, ROC-AUC 90,96%) + grafik | Selesai |
| 5 | 19 Des | Pembuatan server FastAPI & database | Mesin deteksi 3 lapis, riwayat SQLite, dan 9 endpoint REST API | Selesai |
| 6 | 19 Des | Web React 5 halaman, Extension & Docker | 5 halaman web, ekstensi Chrome MV3, Docker, 13/13 pengujian lulus | Selesai |
| 7 | 23 Des | Penyempurnaan UI/UX, logo & deploy | Tema minimalis terang, logo PhishGuard, bahasa ramah awam, Vercel | Selesai |
| 8 | 30 Des | Penyusunan materi presentasi UAS | PPT 12 slide (efek Morph), skrip 4 anggota, dan laporan akhir | Selesai |

### Kendala Utama & Solusinya
1. **Ketimpangan pola data awal (*data leakage*):** Pada dataset PhiUSIIL, 100% link aman berbentuk halaman depan (`https://www.`). Solusinya: menggabungkan dengan dataset Kaggle (`malicious_phish.csv`) menjadi **518.516 link unik** dan menormalisasi awalan `www.`.
2. **Hasil AI sulit dipahami orang awam:** Solusinya: menambahkan alasan penilaian (SHAP + aturan keamanan), kotak saran tindakan, dan mengganti istilah teknis di tampilan web ke bahasa umum.
3. **Ukuran model untuk deploy online gratis:** Model LightGBM diekspor ke evaluator Python murni (`model_lite.json.gz`, ukuran **0,61 MB**, kecepatan **3 ms/link**) sehingga ringan dan siap dijalankan 24 jam di Vercel.

---

## 3. Cara Kerja Sistem & Konsep Cyber Security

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

### Tiga Lapis Pemeriksaan
1. **Lapis 1 – Kecerdasan Buatan (LightGBM + SHAP):** menilai 43 ciri teks alamat link tanpa membuka situsnya, serta menampilkan ciri yang paling memengaruhi penilaian.
2. **Lapis 2 – 16 Aturan Keamanan:** mendeteksi alamat IP, tiruan 50+ merek/bank (BCA, BRI, Mandiri, DANA, OVO, PayPal, Google, dll.), karakter samaran (`xn--`), link pemendek, serta mengecek daftar 100.000 situs populer dunia (tidak termasuk situs gratisan seperti `github.io` dan `sites.google.com`).
3. **Lapis 3 – Pengecekan Info Situs:** memeriksa status DNS aktif, usia domain (WHOIS), keaslian sertifikat SSL/TLS, dan opsi Google Safe Browsing.
4. **Skor Risiko Akhir (0–100):** `0–39` **Aman**, `40–69` **Mencurigakan**, `70–100` **Phishing**.

### Keterkaitan dengan Materi Cyber Security
- **Social Engineering & Phishing (*MITRE ATT&CK T1566*):** memutus serangan di tahap awal sebelum pengguna menyerahkan kredensial.
- **Defense-in-Depth:** pertahanan berlapis 3 lapis agar tidak bergantung pada satu mekanisme saja.
- **Static Analysis:** pemeriksaan aman dari teks URL tanpa mengeksekusi halaman berbahaya (menghindari *malware/drive-by download*).
- **Deteksi Evasion & Obfuscation:** menangkap *typosquatting*, *IDN Homograph*, simbol `@`, pengalihan `//`, dan penyalahgunaan platform publik.
- **CIA Triad (*Confidentiality*) & Human Factor:** melindungi kerahasiaan data pengguna sekaligus mengedukasi pengguna lewat penjelasan yang mudah dipahami.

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
Dilakukan **13 pengujian otomatis** (9 pengujian pembacaan ciri link dan 4 pengujian API server meliputi cek tunggal, cek massal CSV, riwayat, statistik, dan info sistem), dengan hasil **13/13 lulus tanpa error**.

---

## 5. Fitur Aplikasi & Cara Menjalankan

- **5 Halaman Web:** *Cek Link*, *Cek Banyak Link (CSV/TXT hingga 500 link)*, *Riwayat*, *Ringkasan (grafik)*, dan *Info Sistem*, serta dokumentasi API di `/docs`.
- **Menjalankan Lokal:**
  ```powershell
  .\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
  ```
  Lalu buka `http://127.0.0.1:8000` di browser.
- **Ekstensi Chrome:** buka `chrome://extensions` → aktifkan *Developer mode* → *Load unpacked* → pilih folder `extension/`.
