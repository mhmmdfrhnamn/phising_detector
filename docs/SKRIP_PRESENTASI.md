# Skrip Presentasi Video UAS – PhishGuard (4 Anggota)

**Total Durasi Ideal:** ~7–9 menit (semua 4 anggota kebagian presentasi)  
**File Slide:** `docs/PRESENTASI_PHISHGUARD.pptx`

---

## Bagian 1 – Rafendi (2023020100014) | Slide 1–3 (~2 menit)

- **Slide 1 (Cover):**
  > "Assalamu'alaikum warahmatullahi wabarakatuh. Perkenalkan kami dari kelompok PhishGuard mata kuliah Cyber Security. Saya Rafendi, bersama rekan saya M Erico Febriyan, Ach. Dani, dan Muhammad Farhan Amien. Pada tugas UAS ini kami memilih opsi kedua, yaitu membuat sistem pendeteksi URL phishing bernama PhishGuard."
- **Slide 2 (Masalah & Pengembangan):**
  > "Saat ini penipuan lewat tautan palsu atau phishing masih sangat marak. Daftar hitam situs terlarang sering terlambat karena pelaku cepat mengganti domain. Mengikuti alur dasar dari video referensi dosen, kami mengembangkan PhishGuard dengan deteksi tiga lapis agar lebih akurat sekaligus memberi alasan yang mudah dipahami pengguna awam."
- **Slide 3 (Arsitektur 3 Lapis):**
  > "Cara kerja sistem kami dibagi menjadi tiga lapis. Lapis pertama adalah kecerdasan buatan LightGBM yang menilai 43 ciri alamat link tanpa membuka halamannya, sehingga aman dari malware. Lapis kedua adalah 16 aturan keamanan untuk menangkap alamat IP, situs tiruan merek/bank, dan mengecek daftar 100 ribu situs populer. Lapis ketiga mengecek info situs seperti DNS, usia domain, dan sertifikat SSL. Selanjutnya bagian dataset akan dijelaskan oleh Erico."

---

## Bagian 2 – M Erico Febriyan (2023020100055) | Slide 4–5 (~1,5 menit)

- **Slide 4 (Dataset & Pembersihan Data):**
  > "Terima kasih Rafendi. Untuk melatih AI, kami menggabungkan dua dataset publik, yaitu PhiUSIIL 2024 dan Kaggle Malicious URLs. Kenapa digabung? Karena di PhiUSIIL semua link aman hanya berbentuk halaman depan `https://www.`, sehingga berisiko menimbulkan bias atau data leakage. Setelah dibersihkan, kami mendapatkan 518.516 link unik yang dibagi 70% latih, 15% validasi, dan 15% uji."
- **Slide 5 (44 Ciri Link):**
  > "Dari setiap link, sistem mengekstrak 44 ciri secara otomatis, mulai dari panjang link, jumlah subdomain dan tanda hubung, akhiran situs mencurigakan seperti `.xyz`, hingga kemiripan nama domain terhadap lebih dari 50 merek dan bank populer seperti PayPal, BCA, BRI, Mandiri, dan DANA. Selanjutnya hasil pengujian model AI akan dijelaskan oleh Ach. Dani."

---

## Bagian 3 – Ach. Dani (2023020100074) | Slide 6–8 (~2 menit)

- **Slide 6 (Perbandingan 4 Model AI):**
  > "Terima kasih Erico. Kami membandingkan empat metode AI pada 77.778 link uji: Logistic Regression, Random Forest, XGBoost, dan LightGBM. Hasil terbaik diraih LightGBM dengan akurasi 84,69%, F1-Score 78,25%, dan ROC-AUC 90,96%. Pada uji kestabilan 5-Fold Cross-Validation, hasilnya juga sangat stabil di 83,93% dengan selisih hanya 0,18%."
- **Slide 7 (Confusion Matrix & SHAP):**
  > "Di sini terlihat Confusion Matrix ketepatan tebakan model, serta grafik SHAP yang menunjukkan ciri alamat paling berpengaruh seperti jumlah subdomain, panjang path, jumlah tanda hubung, dan akhiran situs mencurigakan."
- **Slide 8 (Pengujian & Tech Stack):**
  > "Kami juga menjalankan 13 pengujian otomatis dengan pytest untuk memastikan fungsi pembacaan ciri dan API server berjalan tanpa error, dan semuanya lulus. Model akhirnya berhasil kami kompresi menjadi 0,61 MB sehingga ringan dan cepat. Selanjutnya fitur dan demo aplikasi akan dibawakan oleh Muhammad Farhan Amien."

---

## Bagian 4 – Muhammad Farhan Amien (2023020100042) | Slide 9–12 + Live Demo (~3,5 menit)

- **Slide 9 (Konsep Cyber Security pada PhishGuard):**
  > "Terima kasih Dani. Sebelum masuk ke demo, saya ingin merangkum keterkaitan PhishGuard dengan materi Cyber Security. Pertama, sistem ini memutus serangan *Social Engineering* atau *MITRE ATT&CK T1566 (Phishing)* di tahap awal sebelum korban menyerahkan data. Kedua, kami menerapkan *Defense-in-Depth* lewat 3 lapis deteksi. Ketiga, kami memakai *Static Analysis* agar pemeriksaan aman tanpa membuka situs berbahaya. Keempat, sistem mendeteksi teknik penyamaran penyerang seperti *typosquatting*, *IDN Homograph*, dan penyalahgunaan situs publik. Kelima, pengecekan DNS, umur domain WHOIS, dan sertifikat SSL/TLS. Dan terakhir, kami menjaga *Confidentiality* pada *CIA Triad* sekaligus mengedukasi faktor manusia lewat penjelasan alasan yang mudah dipahami."
- **Slide 10 (Fitur & Desain Ramah Pengguna):**
  > "Pada tampilan web, kami sengaja menggunakan desain minimalis terang dengan logo khusus PhishGuard dan bahasa yang sederhana agar pengguna awam langsung paham tanpa bingung istilah teknis. Fiturnya ada Cek Link, Cek Banyak Link hingga 500 link, Riwayat, Ringkasan grafik, Info Sistem, dan ekstensi Chrome."
- **Slide 11 (Live Demo – Share Screen Aplikasi PhishGuard):**
  1. Buka web PhishGuard (link Vercel atau `http://127.0.0.1:8000`).
  2. Klik contoh **KlikBCA (Aman)** → tunjukkan hasil **AMAN**, kotak saran, dan informasi situs.
  3. Klik contoh **Link Palsu PayPal** → tunjukkan hasil **PHISHING (100/100)**, kotak peringatan, daftar alasan *typosquatting*, dan grafik pola paling berpengaruh.
  4. Pindah ke tab **Cek Banyak Link** → unduh contoh CSV, unggah, klik **Mulai Periksa** → tunjukkan hasil massal.
  5. Tunjukkan sekilas tab **Riwayat**, **Ringkasan**, dan **Info Sistem** (+ ikon Chrome Extension jika terpasang).
- **Slide 12 (Kesimpulan & Penutup):**
  > "Kesimpulannya, PhishGuard berhasil dibangun secara utuh dengan deteksi 3 lapis yang akurat, transparan, dan mudah digunakan masyarakat umum. Sekian presentasi dari kelompok kami, kurang lebihnya mohon maaf. Wassalamu'alaikum warahmatullahi wabarakatuh."
