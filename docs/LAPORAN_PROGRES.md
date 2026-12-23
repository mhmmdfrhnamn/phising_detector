# Laporan Progres Pengerjaan – PhishGuard

**Mata Kuliah:** Cyber Security (Tugas UAS – Opsi 2: Pendeteksi Link Phishing)  
**Periode Pengerjaan:** 19 – 23 Desember 2026  
**Repository:** https://github.com/mhmmdfrhnamn/phising_detector  

**Anggota Kelompok:**
1. Muhammad Farhan Amien (2023020100042)
2. M Erico Febriyan (2023020100055)
3. Ach. Dani (2023020100074)
4. Rafendi (2023020100014)

---

## Ringkasan Progres per Tahap

| Tahap | Tanggal | Kegiatan Utama | Hasil | Status |
|---|---|---|---|---|
| 1 | 19 Des | Perancangan sistem & persiapan proyek | Rancangan deteksi 3 lapis, struktur folder, Git, dan lingkungan Python | ✅ Selesai |
| 2 | 19 Des | Pengumpulan & pembersihan data | 518.516 contoh link unik (gabungan 2 dataset) + grafik sebaran data | ✅ Selesai |
| 3 | 19 Des | Pembuatan ekstraktor ciri link | 44 ciri alamat link yang dicek otomatis + 9 pengujian lulus | ✅ Selesai |
| 4 | 19 Des | Pelatihan & perbandingan 4 model AI | LightGBM terbaik (akurasi 84,69%, ROC-AUC 90,96%) + grafik hasil | ✅ Selesai |
| 5 | 19 Des | Pembuatan server & database | Mesin deteksi 3 lapis, penyimpanan riwayat (SQLite), dan layanan API | ✅ Selesai |
| 6 | 19 Des | Pembuatan web, ekstensi Chrome & Docker | 5 halaman web, ekstensi browser Chrome, dan 13/13 pengujian lulus | ✅ Selesai |
| 7 | 23 Des | Penyempurnaan tampilan, logo & demo | Tampilan minimalis terang, logo PhishGuard, bahasa ramah pengguna, siap demo | ✅ Selesai |

---

## Kendala Utama & Cara Mengatasinya

1. **Ketimpangan pola pada data awal:**
   - *Masalah:* Pada dataset pertama (PhiUSIIL), seluruh link aman selalu berbentuk halaman depan (`https://www.nama-situs.com`). Jika langsung dipakai, AI bisa salah menuduh link asli yang panjang sebagai penipuan.
   - *Solusi:* Menggabungkan data dengan dataset kedua dari Kaggle (total 518.516 link unik) dan menyeragamkan format awalan link agar AI belajar dari pola yang benar.
2. **Hasil AI yang sulit dipahami orang awam:**
   - *Masalah:* Sistem pendeteksi biasa hanya menampilkan tulisan "Aman" atau "Bahaya" tanpa alasan, serta banyak memakai istilah teknis.
   - *Solusi:* Menampilkan alasan penilaian untuk setiap link, menambahkan saran tindakan yang jelas, menyederhanakan bahasa antarmuka, dan membuat tampilan bersih beserta logo khusus PhishGuard.
3. **Pengujian & kesiapan demo:**
   - Seluruh **13 pengujian otomatis** berjalan tanpa error.
   - Aplikasi dapat dijalankan langsung di komputer, melalui Docker, maupun dibagikan secara online saat demo.
