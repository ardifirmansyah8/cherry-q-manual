# Panduan Pintar Chery Q

Panduan pemilik Chery Q yang ditulis ulang dengan bahasa sederhana: cari lampu peringatan, langkah-langkah cara melakukan sesuatu, ringkasan tiap bagian, kamus istilah, tips, kuis, dan model 3D sederhana yang pintu, kap, back door, dan tutup port pengisiannya bisa dibuka.

**Bukan situs resmi Chery.** Isinya disusun ulang dari Buku Panduan Pemilik Chery Q (versi T12AEVRHOM20EN01, April 2025) dan belum ditinjau oleh Chery. Jika ragu, ikuti buku panduan asli atau hubungi bengkel resmi Chery. Model 3D dibuat sendiri sebagai gambaran sederhana, bukan gambar resmi.

Gambar halaman dan teks lengkap buku panduan asli tidak disertakan di repositori ini. Tautan "buku asli" menunjukkan nomor halaman yang bisa dibuka di buku panduan Anda sendiri.

## Menjalankan

Situs statis tanpa build. Buka lewat server lokal, misalnya:

```
python3 -m http.server 8000
```

lalu buka http://localhost:8000. Model 3D memakai three.js dari cdn.jsdelivr.net, dan huruf dari Google Fonts.

## Nomor penting dan Peta SPKLU

Halaman Darurat memuat nomor penting (112, layanan pelanggan Chery Indonesia, call center Jasa Marga 133) yang dicek pada 2 Desember 2026. Nomor bisa berubah; cek ulang secara berkala.

Peta SPKLU (`#spklu`) memuat data stasiun pengisian langsung dari [petaspklu.id](https://petaspklu.id) (didukung PLN) saat halaman dibuka; data itu tidak disalin ke repositori ini. Peta dasar dari [OpenStreetMap](https://www.openstreetmap.org/copyright), digambar dengan Leaflet. Lokasi pengguna hanya dipakai di browser untuk mengurutkan SPKLU terdekat.
