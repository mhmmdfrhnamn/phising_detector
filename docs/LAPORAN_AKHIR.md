# LAPORAN AKHIR TUGAS UAS CYBER SECURITY

## PhishGuard: Aplikasi Pendeteksi Link Phishing dengan Kecerdasan Buatan dan Penjelasan Alasan

---

## BAB I – PENDAHULUAN

### 1.1 Latar Belakang
Penipuan melalui tautan palsu (*phishing*) masih menjadi salah satu ancaman keamanan siber yang paling sering menjebak pengguna internet. Cara tradisional yang hanya mengandalkan daftar situs terlarang sering terlambat, karena pelaku penipuan sangat cepat membuat alamat situs baru.

Untuk mengatasi hal tersebut, kami membangun **PhishGuard**, sebuah aplikasi web yang memeriksa keamanan sebuah link sebelum diklik. Sistem ini memadukan kecerdasan buatan (*Machine Learning*), aturan keamanan dasar, serta pemeriksaan informasi situs, lalu menjelaskan alasannya dengan bahasa yang mudah dipahami.

### 1.2 Tujuan & Pengembangan dari Referensi
Mengikuti alur dasar dari video referensi (pengguna memasukkan link → sistem memeriksa → hasil ditampilkan), kami mengembangkan beberapa hal penting:
- Menggunakan gabungan 2 dataset besar (**518.516 link unik**) yang sudah dibersihkan agar tidak bias.
- Membandingkan **4 metode kecerdasan buatan** untuk memilih yang paling akurat dan stabil.
- Menggunakan **3 lapis pemeriksaan** agar hasil lebih dapat diandalkan.
- Menyediakan alasan di balik setiap hasil penilaian serta tampilan yang ramah untuk pengguna awam.

---

## BAB II – CARA KERJA & RANCANGAN SISTEM

### 2.1 Data Pelatihan
Sistem dilatih menggunakan gabungan dua kumpulan data publik, yaitu **PhiUSIIL (UCI, 2024)** dan **Malicious URLs (Kaggle)**. Penggabungan ini penting karena pada dataset pertama semua link aman hanya berupa halaman depan (`https://www.`), sehingga perlu dilengkapi dengan contoh link aman yang memiliki alamat halaman lebih panjang.

Setelah duplikat dibersihkan, terkumpul **518.516 link unik** (331.938 link aman dan 186.578 link phishing), lalu dibagi menjadi **70% data latih**, **15% data validasi**, dan **15% data uji**.

![Distribusi Kelas Dataset](images/eda_class_distribution.png)

![Korelasi Ciri Alamat dengan Link Phishing](images/eda_feature_correlation.png)

### 2.2 Arsitektur Pemeriksaan 3 Lapis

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

1. **Lapis 1 – Analisis Kecerdasan Buatan:** membaca 43 ciri teks dari alamat link (panjang link, jumlah titik/tanda hubung, akhiran situs, kata kunci mencurigakan, dan kemiripan nama merek) **tanpa membuka situsnya**, sehingga aman dari virus/malware.
2. **Lapis 2 – Aturan Keamanan:** 16 aturan untuk menangkap pola penipuan yang jelas, seperti alamat berupa angka IP, nama situs yang meniru merek/bank terkenal (PayPal, Google, BCA, BRI, DANA, dll.), link pemendek, serta daftar 100.000 situs populer dunia (tidak termasuk situs gratisan seperti `github.io` atau `sites.google.com` yang sering disalahgunakan).
3. **Lapis 3 – Pengecekan Info Situs:** memeriksa apakah situs benar-benar aktif, sudah berapa lama situs berdiri, dan apakah koneksi keamanannya (gembok SSL) valid.
4. **Hasil Akhir (Skor 0–100):** `0–39` **Aman**, `40–69` **Mencurigakan**, `70–100` **Phishing**, dilengkapi saran tindakan yang jelas.

---

## BAB III – IMPLEMENTASI APLIKASI

### 3.1 Teknologi yang Digunakan
- **Kecerdasan Buatan & Data:** Python, scikit-learn, XGBoost, LightGBM, SHAP.
- **Server & Database:** FastAPI, SQLite.
- **Tampilan Web:** React, TypeScript, Tailwind CSS, Recharts.
- **Fitur Tambahan:** Ekstensi browser Chrome dan paket Docker.

### 3.2 Fitur Utama
1. **Cek Link:** memeriksa 1 link dengan indikator risiko, saran singkat, daftar alasan, dan informasi situs.
2. **Cek Banyak Link:** mengunggah file berisi hingga 500 link sekaligus lalu mengunduh hasilnya.
3. **Riwayat & Ringkasan:** menyimpan hasil pemeriksaan sebelumnya serta menampilkan grafik statistik.
4. **Info Sistem & Ekstensi Chrome:** menampilkan hasil pengujian AI di web dan memeriksa situs aktif langsung dari browser Chrome.
5. **Tampilan Ramah Pengguna:** menggunakan tema minimalis terang, logo khusus PhishGuard, dan bahasa non-teknis agar tidak membingungkan pengguna umum.

---

## BAB IV – HASIL DAN PENGUJIAN

### 4.1 Perbandingan 4 Metode AI (Data Uji – 77.778 Link)

| Metode AI | Ketepatan Total (Accuracy) | Akurasi Peringatan (Precision) | Daya Tangkap Phishing (Recall) | F1-Score | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Logistic Regression | 73.56% | 63.33% | 62.96% | 63.15% | 77.64% |
| Random Forest | 84.61% | 79.75% | 76.71% | 78.20% | 90.67% |
| XGBoost | 84.47% | 79.69% | 76.26% | 77.94% | 90.74% |
| **LightGBM (Dipilih)** | **84.69%** | **80.05%** | **76.53%** | **78.25%** | **90.96%** |

Pada uji kestabilan 5 kali lipat (*5-Fold Cross-Validation*), LightGBM mencatat rata-rata akurasi **83,93% (±0,18%)** dan ROC-AUC **89,96% (±0,13%)**, yang menunjukkan performa stabil.

![Perbandingan 4 Metode AI](images/model_comparison.png)

![Ringkasan Tebakan Benar vs Salah (Confusion Matrix)](images/confusion_matrix.png)

![Kurva ROC](images/roc_curve.png)

### 4.2 Ciri Link Paling Berpengaruh & Pengujian Sistem
Dari analisis pengaruh ciri (SHAP), tanda yang paling banyak membantu membedakan situs asli dan palsu adalah jumlah subdomain, panjang path/link, jumlah tanda hubung, akhiran situs (TLD) mencurigakan, dan keacakan huruf pada nama domain.

![12–20 Ciri Alamat Paling Berpengaruh](images/feature_importance.png)

Selain pengujian model AI, dilakukan pula **13 pengujian otomatis** untuk memeriksa fungsi pembacaan ciri link dan layanan server, dan seluruhnya (**13/13**) berhasil lulus.

---

## BAB V – KESIMPULAN DAN SARAN

1. Aplikasi **PhishGuard** berhasil dibangun lengkap dari pelatihan AI, server, tampilan web ramah pengguna, ekstensi Chrome, hingga pengujian otomatis.
2. Metode **LightGBM** memberikan hasil terbaik (**ROC-AUC 90,96%**, akurasi **84,69%**) pada data uji yang bersih, dan semakin kuat ketika digabungkan dengan aturan keamanan serta penjelasan alasan.
3. **Saran pengembangan:** ke depan sistem dapat ditambah pemeriksaan tampilan/isi halaman web secara aman serta pembaruan data latih berkala agar selalu mengikuti modus penipuan terbaru.

---

## DAFTAR PUSTAKA
1. Prasad, A., & Chandra, S. (2024). *PhiUSIIL Phishing URL Dataset*. UCI ML Repository.
2. Siddhartha, M. (2021). *Malicious URLs Dataset*. Kaggle.
3. Ke, G., et al. (2017). *LightGBM: A Highly Efficient Gradient Boosting Decision Tree*. NeurIPS.
4. Lundberg, S. M., & Lee, S. I. (2017). *A Unified Approach to Interpreting Model Predictions (SHAP)*. NeurIPS.
5. Le Pochat, V., et al. (2019). *Tranco: A Research-Oriented Top Sites Ranking Hardened Against Manipulation*. NDSS.
