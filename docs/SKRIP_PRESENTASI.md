# Skrip Presentasi Video UAS – PhishGuard (4 Anggota)

**Mata Kuliah:** Cyber Security (TI-7C&D)  
**Estimasi Durasi:** ± 7–9 menit (semua anggota kebagian bicara)  
**Slide:** `PRESENTASI_PHISHGUARD.pptx` (12 Slide)  

> *Catatan untuk tim: Jangan dibaca terlalu cepat atau kaku ya — anggap lagi menjelaskan santai tapi sopan ke dosen dan teman-teman. Boleh ditambah gestur atau penekanan di poin penting.*

---

## Bagian 1 – Rafendi (2023020100014) | Slide 1–3 (± 2 menit)

### Slide 1 – Pembukaan & Perkenalan
"Assalamu'alaikum warahmatullahi wabarakatuh, selamat pagi/siang/malam Bapak/Ibu dosen dan teman-teman semua. Perkenalkan, kami dari kelompok PhishGuard untuk tugas UAS mata kuliah Cyber Security. Di sini saya Rafendi, bersama tiga rekan saya: M Erico Febriyan, Ach. Dani, dan Muhammad Farhan Amien. Untuk tugas UAS ini, kami memilih opsi kedua, yaitu membangun aplikasi pendeteksi link phishing yang kami beri nama **PhishGuard**."

### Slide 2 – Kenapa PhishGuard Dibuat?
"Kalau kita lihat di sekitar kita sekarang, penipuan lewat link palsu atau *phishing* itu makin sering terjadi—misalnya lewat chat WhatsApp, SMS, atau email yang pura-pura dari bank atau dompet digital. Nah, cara lama yang cuma mengandalkan daftar situs terlarang itu sering telat, karena pelaku gampang banget bikin domain baru yang cuma hidup beberapa jam.

Selain itu, kebanyakan alat pendeteksi link cuma kasih tulisan 'Bahaya' tanpa kasih tahu alasannya, jadi orang awam sering bingung. Karena itu, selain mengikuti alur dasar dari video referensi dosen, kami kembangkan PhishGuard dengan tiga lapis pemeriksaan dan penjelasan yang gampang dipahami."

### Slide 3 – Arsitektur 3 Lapis
"Supaya lebih aman dan akurat, cara kerja PhishGuard kami bagi jadi tiga lapis, atau dalam Cyber Security disebut *Defense-in-Depth*.
- **Lapis pertama**, pakai kecerdasan buatan (*LightGBM*) yang cuma membaca teks alamat link-nya saja—tanpa membuka situsnya—jadi aman dari virus atau malware.
- **Lapis kedua**, ada 16 aturan keamanan untuk menangkap ciri penipuan yang jelas, seperti alamat berupa angka IP, situs tiruan bank atau merek terkenal, dan pengecekan daftar 100 ribu situs populer dunia.
- **Lapis ketiga**, mengecek langsung info situsnya, mulai dari apakah situsnya aktif, sudah berapa lama domainnya dibuat, sampai apakah koneksi gembok SSL-nya asli.

Nah, untuk penjelasan soal data yang kami pakai melatih AI-nya, akan dilanjutkan oleh Erico. Silakan, Erico."

---

## Bagian 2 – M Erico Febriyan (2023020100055) | Slide 4–5 (± 1,5 menit)

### Slide 4 – Dataset & Pembersihan Data
"Terima kasih, Rafendi. Oke, sekarang saya lanjut ke bagian data pelatihannya. Supaya AI kami pintar membedakan mana link asli dan mana link penipuan, kami menggabungkan dua kumpulan data publik, yaitu PhiUSIIL tahun 2024 dan dataset dari Kaggle.

Kenapa harus digabung? Karena waktu kami cek, di dataset PhiUSIIL semua link yang aman itu bentuknya cuma halaman depan saja, kayak `https://www.namasitus.com`. Kalau langsung dilatih tanpa digabung, nanti AI-nya malah 'curang'—semua link asli yang agak panjang bisa langsung dituduh phishing. Nah, setelah kami gabung dan bersihkan duplikatnya, kami dapat **518.516 link unik**, lalu kami bagi 70% untuk latihan, 15% untuk validasi, dan 15% untuk ujian akhir."

### Slide 5 – 44 Ciri Alamat Link
"Dari setiap link yang masuk, sistem langsung membaca 44 ciri secara otomatis. Secara garis besar ada empat kelompok:
1. **Panjang dan isi alamatnya**, seperti jumlah titik, tanda hubung, dan angka.
2. **Struktur domainnya**, misalnya terlalu banyak subdomain atau pakai akhiran situs yang sering disalahgunakan seperti `.xyz` dan `.tk`.
3. **Pola penyamaran**, misalnya pakai simbol `@`, link pemendek seperti `bit.ly`, atau huruf yang acak.
4. **Perlindungan merek**, yaitu mengecek kata-kata sensitif seperti *login* atau *verify*, sekaligus mengecek apakah nama situsnya sengaja dibuat mirip dengan lebih dari 50 merek dan bank terkenal, termasuk BCA, BRI, Mandiri, DANA, OVO, sampai PayPal.

Selanjutnya, hasil pengujian AI dan perbandingan algoritmanya akan dijelaskan oleh Ach. Dani. Silakan, Dani."

---

## Bagian 3 – Ach. Dani (2023020100074) | Slide 6–8 (± 2 menit)

### Slide 6 – Perbandingan 4 Metode AI
"Terima kasih, Erico. Setelah datanya siap, kami tidak cuma pakai satu metode saja, tapi kami bandingkan empat metode *Machine Learning* sekaligus pada lebih dari 77 ribu link uji: yaitu Logistic Regression, Random Forest, XGBoost, dan LightGBM.

Dari tabel dan grafik di layar, bisa dilihat **LightGBM** keluar sebagai yang terbaik dengan akurasi **84,69%** dan skor pemisahan (*ROC-AUC*) **90,96%**. Kami juga menguji kestabilannya sebanyak 5 kali lipat, dan hasilnya konsisten di kisaran 83,9% dengan selisih cuma 0,18%, artinya modelnya stabil dan tidak sekadar menghafal data."

### Slide 7 – Confusion Matrix & Faktor Penentu
"Di sebelah kiri ini adalah ringkasan tebakan benar dan salah dari model kami, di mana lebih dari 44 ribu link aman dan 21 ribu link phishing berhasil ditebak dengan tepat. Sedangkan di sebelah kanan, ini adalah faktor-faktor yang paling berpengaruh menurut AI—yang paling besar pengaruhnya adalah jumlah subdomain, panjang alamat link, jumlah tanda hubung, akhiran situs yang mencurigakan, dan keacakan nama domain."

### Slide 8 – Pengujian Otomatis & Teknologi
"Selain menguji AI-nya, kami juga membuat **13 pengujian otomatis** untuk mengecek apakah fitur pembacaan link dan server-nya jalan tanpa error, dan alhamdulillah 13 dari 13 semuanya lulus. Model AI-nya juga berhasil kami perkecil jadi cuma **0,61 MB**, jadi proses pengecekan sangat cepat—sekitar 3 milidetik per link—dan siap dijalankan 24 jam secara online.

Untuk bagian keterkaitan dengan materi Cyber Security, fitur web, sekaligus demo langsung aplikasinya akan dibawakan oleh Farhan. Silakan, Farhan."

---

## Bagian 4 – Muhammad Farhan Amien (2023020100042) | Slide 9–12 + Live Demo (± 3,5 menit)

### Slide 9 – Konsep Cyber Security pada PhishGuard
"Terima kasih, Dani. Nah, sebelum kita masuk ke demo aplikasinya, saya ingin merangkum dulu gimana proyek PhishGuard ini nyambung langsung dengan materi kuliah **Cyber Security** kita:
1. Pertama, soal **Social Engineering dan Phishing** (dalam standar *MITRE ATT&CK* kodenya T1566)—PhishGuard hadir di pintu paling depan untuk menahan serangan sebelum pengguna terlanjur klik dan mengisi password.
2. Kedua, konsep **Defense-in-Depth** atau pertahanan berlapis, karena kita tidak bergantung pada satu sistem saja, melainkan gabungan AI, aturan keamanan, dan pengecekan info situs.
3. Ketiga, **Static Analysis**—pemeriksaan cukup dari teks link-nya tanpa membuka situs berbahaya, jadi aman dari malware.
4. Keempat, deteksi **teknik penyamaran pelaku**, seperti *typosquatting* atau meniru nama merek, karakter samaran, sampai penyalahgunaan situs gratisan seperti `github.io` dan `sites.google.com`.
5. Kelima, pengecekan infrastruktur dan keamanan koneksi seperti DNS, usia domain yang masih baru, serta validitas sertifikat **SSL/TLS**.
6. Dan terakhir, menjaga kerahasiaan data pengguna (*Confidentiality* pada *CIA Triad*) sekaligus mengedukasi orang awam agar makin peka terhadap ciri-ciri phishing."

### Slide 10 – Fitur & Desain Ramah Pengguna
"Dari sisi tampilan, kami sengaja bikin desain yang bersih, terang, dan pakai bahasa sehari-hari—bukan bahasa teknis—supaya orang awam yang baru pertama kali buka web ini langsung paham tanpa merasa bingung. Fiturnya lengkap: ada Cek Link tunggal, Cek Banyak Link sampai 500 link lewat file CSV, Riwayat, Ringkasan grafik, halaman Info Sistem, plus ekstensi browser Chrome."

### Slide 11 – Live Demo Aplikasi *(Ganti tampilan ke browser PhishGuard)*
"Oke, sekarang langsung saja kita coba aplikasinya.
1. Pertama, saya coba masukkan link resmi, misalnya **KlikBCA**. Nah, langsung keluar status **AMAN** dengan skor rendah, ada kotak saran singkat bahwa link ini aman dibuka, plus info usia situs dan status koneksinya.
2. Sekarang kita coba link phishing tiruan, misalnya **`paypa1-secure-login.xyz`** yang pakai angka 1 menggantikan huruf L. Hasilnya langsung terdeteksi **PHISHING** dengan skor 100, muncul peringatan agar jangan memasukkan data pribadi, dan di sebelah kanan langsung dijelaskan alasannya: nama situs mirip PayPal, akhiran `.xyz` mencurigakan, dan ada grafik pola alamat yang paling meningkatkan risiko.
3. Kalau kita punya banyak link yang mau dicek sekaligus, kita tinggal pindah ke menu **Cek Banyak Link**, unggah file CSV—di sini saya coba pakai contoh 5 link—klik **Mulai Periksa**, dan langsung keluar ringkasan berapa yang aman dan berapa yang penipuan, lengkap dengan tombol simpan hasil ke CSV.
4. Semua yang baru kita cek tadi otomatis masuk ke menu **Riwayat**, grafiknya tampil di menu **Ringkasan**, dan hasil pengujian AI-nya bisa dilihat langsung di menu **Info Sistem**. Di pojok kanan browser juga ada ekstensi Chrome PhishGuard yang bisa langsung mengecek tab yang sedang kita buka."

### Slide 12 – Kesimpulan & Penutup *(Kembali ke Slide 12)*
"Jadi kesimpulannya, aplikasi PhishGuard sudah berhasil kami bangun secara utuh dengan pertahanan tiga lapis yang cepat, transparan, dan mudah digunakan siapa saja. Ke depannya, sistem ini masih bisa dikembangkan lagi dengan pemeriksaan isi halaman web secara aman dan pembaruan data berkala mengikuti modus phishing terbaru.

Sekian presentasi dari kelompok kami. Terima kasih banyak atas perhatian Bapak/Ibu dosen dan teman-teman semua, mohon maaf apabila ada kekurangan. Wassalamu'alaikum warahmatullahi wabarakatuh."
