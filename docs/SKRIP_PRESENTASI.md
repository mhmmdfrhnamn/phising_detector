# Skrip Presentasi Video UAS – PhishGuard (Kelompok 2 – 9 Anggota)

**Mata Kuliah:** Cyber Security (TI-7C&D)  
**Kelompok:** Kelompok 2 (Opsi 2 – Sistem Deteksi URL Phishing)  
**Slide:** `PRESENTASI_PHISHGUARD.pptx` (12 Slide)  
**Estimasi Durasi:** ± 9–11 menit (semua 9 anggota kebagian presentasi)

> *Catatan untuk tim: Dibawakan santai dan mengalir saja, tidak perlu hafal kata per kata—yang penting poin utamanya tersampaikan jelas.*

---

## 1. Ach. Taufik (2023020100010) | Slide 1–2 (± 1,5 menit)

### Slide 1 – Pembukaan & Perkenalan Kelompok 2
"Assalamu'alaikum warahmatullahi wabarakatuh, selamat pagi/siang/malam Bapak/Ibu dosen dan teman-teman semua. Kami dari **Kelompok 2** mata kuliah Cyber Security. Saya Ach. Taufik, dan di tugas UAS ini kelompok kami memilih opsi kedua, yaitu membuat sistem pendeteksi link phishing yang kami beri nama **PhishGuard**."

### Slide 2 – Kenapa PhishGuard Dibuat?
"Kalau kita lihat sekarang, penipuan lewat link palsu atau *phishing* makin sering terjadi—entah lewat chat WhatsApp, SMS, atau email yang pura-pura dari bank maupun dompet digital. Cara lama yang cuma mengandalkan daftar situs terlarang sering terlambat, karena pelaku gampang bikin domain baru yang cuma hidup beberapa jam.

Selain itu, kebanyakan alat pendeteksi link cuma kasih tulisan 'Bahaya' tanpa kasih tahu alasannya, jadi orang awam sering bingung. Karena itu, selain mengikuti alur dasar dari video referensi dosen, kami kembangkan PhishGuard dengan tiga lapis pemeriksaan dan penjelasan yang gampang dipahami."

---

## 2. Ach. Deny Ghasmal Fuadi (2023020100029) | Slide 3 (± 1 menit)

### Slide 3 – Arsitektur Pertahanan 3 Lapis
"Halo, saya Ach. Deny Ghasmal Fuadi. Di slide ini saya akan menjelaskan cara kerja PhishGuard. Supaya lebih aman dan akurat, sistemnya kami bagi jadi tiga lapis, atau dalam Cyber Security disebut *Defense-in-Depth*:
- **Lapis pertama**, pakai kecerdasan buatan (*LightGBM*) yang cuma membaca teks alamat link-nya saja—tanpa membuka situsnya—jadi aman dari virus atau malware.
- **Lapis kedua**, ada 16 aturan keamanan untuk menangkap ciri penipuan yang jelas, seperti alamat berupa angka IP, situs tiruan bank atau merek terkenal, dan pengecekan daftar 100 ribu situs populer dunia.
- **Lapis ketiga**, mengecek langsung info situsnya, mulai dari apakah situsnya aktif, sudah berapa lama domainnya dibuat, sampai apakah koneksi gembok SSL-nya asli."

---

## 3. Rafendi (2023020100114) | Slide 4 (± 1 menit)

### Slide 4 – Dataset & Pembersihan Data
"Perkenalkan, saya Rafendi. Sekarang saya lanjut ke bagian data pelatihannya. Supaya AI kami pintar membedakan mana link asli dan mana link penipuan, kami menggabungkan dua kumpulan data publik, yaitu PhiUSIIL tahun 2024 dan dataset dari Kaggle.

Kenapa harus digabung? Karena waktu kami cek, di dataset PhiUSIIL semua link yang aman bentuknya cuma halaman depan saja, kayak `https://www.namasitus.com`. Kalau langsung dilatih tanpa digabung, nanti AI-nya malah 'curang'—semua link asli yang agak panjang bisa langsung dituduh phishing. Setelah kami gabung dan bersihkan duplikatnya, kami dapat **518.516 link unik**, lalu dibagi 70% untuk latihan, 15% validasi, dan 15% ujian akhir."

---

## 4. M. Erico Febrian (2023020100055) | Slide 5 (± 1 menit)

### Slide 5 – 44 Ciri Alamat Link
"Halo, saya M. Erico Febrian. Berikutnya kita lihat apa saja yang dibaca sistem dari sebuah link. Secara otomatis, PhishGuard membaca 44 ciri yang dibagi jadi empat kelompok:
1. **Panjang dan isi alamatnya**, seperti jumlah titik, tanda hubung, dan angka.
2. **Struktur domainnya**, misalnya terlalu banyak subdomain atau pakai akhiran situs yang sering disalahgunakan seperti `.xyz` dan `.tk`.
3. **Pola penyamaran**, misalnya pakai simbol `@`, link pemendek seperti `bit.ly`, atau huruf yang acak.
4. **Perlindungan merek**, yaitu mengecek kata-kata sensitif seperti *login* atau *verify*, sekaligus mengecek apakah nama situsnya sengaja dibuat mirip lebih dari 50 merek dan bank terkenal, termasuk BCA, BRI, Mandiri, DANA, OVO, sampai PayPal."

---

## 5. Ach. Dani (2023020100074) | Slide 6 (± 1 menit)

### Slide 6 – Perbandingan 4 Metode AI
"Saya Ach. Dani. Di bagian evaluasi model, kami tidak cuma pakai satu metode saja, tapi kami bandingkan empat metode *Machine Learning* sekaligus pada lebih dari 77 ribu link uji: Logistic Regression, Random Forest, XGBoost, dan LightGBM.

Dari tabel dan grafik di layar, bisa dilihat **LightGBM** keluar sebagai yang terbaik dengan akurasi **84,69%** dan skor pemisahan (*ROC-AUC*) **90,96%**. Kami juga menguji kestabilannya sebanyak 5 kali lipat, dan hasilnya konsisten di 83,93% dengan selisih cuma 0,18%, artinya modelnya stabil dan tidak sekadar menghafal data."

---

## 6. Amir Rozy (2023020100072) | Slide 7 (± 1 menit)

### Slide 7 – Confusion Matrix & Faktor Penentu (SHAP)
"Perkenalkan, saya Amir Rozy. Di slide ini kita bisa lihat dua hasil penting dari model LightGBM. Di sebelah kiri adalah ringkasan tebakan benar dan salah pada 77.778 link uji, di mana lebih dari 44 ribu link aman dan 21 ribu link phishing berhasil ditebak dengan tepat.

Sedangkan di sebelah kanan adalah grafik faktor yang paling berpengaruh menurut AI (*SHAP*). Yang paling besar pengaruhnya adalah jumlah subdomain, panjang alamat link, jumlah tanda hubung, akhiran situs yang mencurigakan, dan keacakan nama domain."

---

## 7. Zaiful Bahri (2023020100080) | Slide 8 (± 1 menit)

### Slide 8 – Pengujian Otomatis & Teknologi
"Halo, saya Zaiful Bahri. Selain menguji model AI-nya, kami juga membuat **13 pengujian otomatis** menggunakan *pytest* untuk mengecek apakah fitur pembacaan link dan API server berjalan tanpa error, dan hasilnya **13 dari 13 semuanya lulus**.

Model AI-nya juga berhasil kami perkecil jadi cuma **0,61 MB** dengan kecepatan cek sekitar 3 milidetik per link, sehingga ringan untuk dijalankan 24 jam secara online di Vercel maupun Docker. Untuk teknologinya, kami pakai Python dan LightGBM di sisi AI, FastAPI dan SQLite di server, React dan Tailwind di tampilan web, plus ekstensi Chrome."

---

## 8. Imron | Slide 9 (± 1 menit)

### Slide 9 – Konsep Cyber Security pada PhishGuard
"Perkenalkan, saya Imron. Sebelum masuk ke demo aplikasinya, saya rangkum dulu bagaimana proyek PhishGuard ini terhubung langsung dengan materi kuliah **Cyber Security** kita:
1. Pertama, soal **Social Engineering dan Phishing** (*MITRE ATT&CK T1566*)—PhishGuard hadir di pintu paling depan untuk menahan serangan sebelum korban terlanjur klik dan mengisi password.
2. Kedua, **Defense-in-Depth** atau pertahanan berlapis lewat gabungan AI, aturan keamanan, dan info situs.
3. Ketiga, **Static Analysis**—pemeriksaan cukup dari teks link tanpa membuka situs berbahaya, jadi aman dari malware.
4. Keempat, deteksi **teknik penyamaran pelaku**, seperti *typosquatting*, karakter samaran, sampai penyalahgunaan situs gratisan seperti `github.io` dan `sites.google.com`.
5. Kelima, pengecekan infrastruktur dan keamanan koneksi seperti DNS, usia domain baru, dan sertifikat **SSL/TLS**.
6. Dan terakhir, menjaga kerahasiaan data (*Confidentiality* pada *CIA Triad*) sekaligus mengedukasi orang awam lewat penjelasan alasan yang mudah dipahami."

---

## 9. M. Farhan Amien (2023020100042) | Slide 10–12 + Live Demo (± 2,5 menit)

### Slide 10 – Fitur & Desain Ramah Pengguna
"Halo, saya M. Farhan Amien. Di bagian terakhir ini saya akan menjelaskan tampilan fitur sekaligus demo langsung aplikasinya. Dari sisi tampilan, kami sengaja bikin desain yang bersih, terang, dan pakai bahasa sehari-hari—bukan bahasa teknis—supaya orang awam yang baru pertama kali buka web ini langsung paham tanpa bingung. Fiturnya lengkap: ada Cek Link tunggal, Cek Banyak Link sampai 500 link lewat file CSV, Riwayat, Ringkasan grafik, halaman Info Sistem, plus ekstensi browser Chrome."

### Slide 11 – Live Demo Aplikasi *(Ganti tampilan ke browser PhishGuard)*
"Oke, sekarang langsung saja kita coba aplikasinya.
1. Pertama, saya coba masukkan link resmi, misalnya **KlikBCA**. Langsung keluar status **AMAN** dengan skor rendah, ada kotak saran singkat bahwa link ini aman dibuka, plus info usia situs dan status koneksinya.
2. Sekarang kita coba link phishing tiruan, misalnya **`paypa1-secure-login.xyz`** yang pakai angka 1 menggantikan huruf L. Hasilnya langsung terdeteksi **PHISHING** dengan skor 100, muncul peringatan agar jangan memasukkan data pribadi, dan di sebelah kanan langsung dijelaskan alasannya: nama situs mirip PayPal, akhiran `.xyz` mencurigakan, dan ada grafik pola alamat yang paling meningkatkan risiko.
3. Kalau mau cek banyak link sekaligus, tinggal pindah ke menu **Cek Banyak Link**, unggah file CSV—saya pakai contoh 5 link—klik **Mulai Periksa**, langsung keluar ringkasan berapa yang aman dan berapa yang penipuan, lengkap dengan tombol simpan hasil ke CSV.
4. Semua yang baru kita cek tadi otomatis masuk ke menu **Riwayat**, grafiknya tampil di menu **Ringkasan**, dan hasil pengujian AI-nya bisa dilihat langsung di menu **Info Sistem**. Di pojok kanan browser juga ada ekstensi Chrome PhishGuard untuk mengecek tab aktif."

### Slide 12 – Kesimpulan & Penutup *(Kembali ke Slide 12)*
"Jadi kesimpulannya, aplikasi PhishGuard sudah berhasil kami bangun secara utuh dengan pertahanan tiga lapis yang cepat, transparan, dan mudah digunakan siapa saja. Ke depannya, sistem ini masih bisa dikembangkan dengan pemeriksaan isi halaman web secara aman dan pembaruan data berkala mengikuti modus phishing terbaru.

Sekian presentasi dari **Kelompok 2**. Terima kasih banyak atas perhatian Bapak/Ibu dosen dan teman-teman semua, mohon maaf apabila ada kekurangan. Wassalamu'alaikum warahmatullahi wabarakatuh."
