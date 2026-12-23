# Laporan Progres Pengerjaan – PhishGuard

**Mata Kuliah:** Cyber Security (Tugas UAS – Opsi 2: Phishing URL Detector)  
**Periode Pengerjaan:** 19 – 23 Desember 2026  
**Repository:** https://github.com/mhmmdfrhnamn/phising_detector  

---

## Ringkasan Progres per Tahap

| Tahap | Tanggal | Kegiatan Utama | Hasil / Output | Status |
|---|---|---|---|---|
| 1 | 19 Des | Perancangan arsitektur & setup proyek | Blueprint hybrid 3 lapis, struktur folder, Git, Python venv | ✅ Selesai |
| 2 | 19 Des | Pengumpulan dataset & EDA | 518.516 URL unik (`PhiUSIIL` + `malicious_phish.csv`), 4 grafik EDA | ✅ Selesai |
| 3 | 19 Des | Ekstraksi fitur URL & pengujian | 44 fitur URL offline (`features.py`) + 9 unit test lulus | ✅ Selesai |
| 4 | 19 Des | Training & evaluasi 4 model ML | LightGBM terbaik (Accuracy 84,69%, ROC-AUC 90,96%), 4 grafik evaluasi | ✅ Selesai |
| 5 | 19 Des | Backend FastAPI & database | Hybrid engine (ML + SHAP + 16 Rules + DNS/WHOIS/SSL), SQLite, 9 endpoint | ✅ Selesai |
| 6 | 19 Des | Frontend React, Extension & Docker | 5 halaman web, Chrome Extension MV3, Dockerfile, 13/13 pytest lulus | ✅ Selesai |
| 7 | 23 Des | Penyempurnaan UI/UX, Logo & Deploy | Tema minimalis terang, logo kustom, bahasa ramah awam, optimasi Docker | ✅ Selesai |

---

## Poin Penting & Solusi Kendala

1. **Mitigasi Data Leakage pada Dataset:**
   - *Kendala:* 100% URL aman di PhiUSIIL berbentuk homepage (`https://www.<domain>`), berisiko membuat model menuduh semua link ber-path sebagai phishing.
   - *Solusi:* Menggabungkan dengan dataset Kaggle `malicious_phish.csv` (total 518.516 URL unik), menormalisasi `www.` & scheme, serta memindahkan cek HTTPS ke lapisan rule.
2. **Transparansi Keputusan & Kemudahan Pengguna Awam:**
   - *Kendala:* Output ML murni bersifat *black-box* dan istilah teknis (SHAP, WHOIS, SSL, Tranco) sulit dipahami pengguna umum.
   - *Solusi:* Menampilkan alasan risiko per URL (TreeSHAP + aturan keamanan), kotak saran tindakan, serta menyederhanakan bahasa dan tampilan menjadi tema minimalis terang dengan logo kustom PhishGuard.
3. **Kesiapan Pengujian & Demo:**
   - Seluruh **13 pengujian otomatis (`pytest`)** lulus (9 unit test fitur + 4 integration test API).
   - Aplikasi siap dijalankan lokal, via Docker (`Dockerfile` & `requirements-prod.txt`), maupun diakses online saat demo menggunakan Cloudflare Tunnel.
