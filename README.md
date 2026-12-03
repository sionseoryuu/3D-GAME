# 🎂 Surprise Birthday Adventure 3D (Web Mini-Game)

Mini-game kado ulang tahun interaktif berbasis web **3D third-person (TPP)** yang berjalan 100% di sisi client (HTML5, WebGL, Vanilla JavaScript). Tanpa library, tanpa CDN, tanpa backend, server, atau database. Cukup upload file statis.

## ✨ Fitur Utama
- **4 Area Eksplorasi**: Halaman Rumah, Ruang Tamu, Kamar Pribadi, dan Secret Garden.
- **Sistem Quest & Inventory**: Mengumpulkan item (Surat, Kunci, Pita, Secret Token) untuk membuka ruangan tersembunyi.
- **Galeri Memories**: Foto dan pesan kenangan yang dapat dikoleksi dan dibuka kembali kapan saja.
- **Birthday Card & Gift Box Cinematic**: Animasi pembukaan kartu ucapan, efek confetti, dan kotak hadiah kejutan.
- **Web Audio Synthesizer**: Musik latar hangat dan efek suara otomatis tanpa memerlukan file audio eksternal.
- **Save System (`localStorage`)**: Menyimpan progres otomatis saat browser di-refresh.
- **Kamera Third-Person**: Kamera orbit di belakang karakter, otomatis naik saat dekat dinding supaya pemain tidak tertutup.
- **Responsif Desktop & Mobile**: Keyboard + mouse maupun layar sentuh (Virtual Joystick + tombol `INTERACT`).

## 🕹️ Kontrol
| Perangkat | Jalan | Putar kamera | Zoom | Interaksi |
|---|---|---|---|---|
| Desktop | `W A S D` | geser mouse (tahan klik) atau `←` `→` | scroll mouse | `E` / `Spasi` |
| Mobile | Joystick kiri | geser jari di layar | - | tombol `INTERACT` |

Karakter bergerak relatif terhadap arah kamera (tekan `W` = maju ke arah yang sedang dilihat kamera).

## 📁 Struktur Folder
```
birthday-game/
├── index.html
├── style.css
├── config.js
├── script.js
├── README.md
└── assets/
    ├── memories/   (taruh foto kenangan di sini)
    └── items/      (taruh gambar hadiah di sini)
```

## 🎨 Cara Kustomisasi Pesan & Hadiah
Buka file `config.js` menggunakan teks editor (VS Code / Notepad) dan ubah bagian berikut:
1. `birthdayPerson`: Nama orang yang berulang tahun.
2. `senderName`: Nama pengirim kado.
3. `greeting`: Isi pesan di dalam kartu ulang tahun.
4. `memories`: Daftar judul, pesan, dan path foto kenangan (bisa memasukkan foto ke folder `assets/memories/`).
5. `gift`: Judul, pesan, gambar hadiah, serta link eksternal opsional (misalnya link video ucapan, playlist, atau voucher).

## 🕹️ Alur Permainan
1. **Halaman**: periksa Kotak Surat → ambil Kunci di Pot Bunga → masuk lewat Pintu Utama.
2. **Ruang Tamu**: ambil Pita Emas di Rak Buku → buka Pintu Kamar.
3. **Kamar**: buka Kotak Rahasia (butuh Pita Emas) untuk mendapat Secret Token → masuk Portal.
4. **Secret Garden**: ambil Kartu Ulang Tahun di altar → buka Hadiah Utama.

## ⚠️ Catatan
- Game 3D memerlukan browser dengan **WebGL** (Chrome, Edge, Firefox, Safari versi terbaru). Hampir semua HP modern sudah mendukung.
- Jangan membuka `index.html` dengan klik ganda jika browser membatasi file lokal; upload ke GitHub Pages atau jalankan server lokal (`python3 -m http.server`).
- Progres lama dari versi 2D tetap bisa dilanjutkan karena format simpanannya sama.

## 🚀 Cara Upload & Jalankan di GitHub Pages
1. Buat repository baru di akun GitHub kamu (misalnya: `happy-birthday-adventure`).
2. Upload seluruh file (`index.html`, `style.css`, `config.js`, `script.js`, `README.md`, serta folder `assets` jika menambahkan foto pribadi).
3. Masuk ke menu **Settings** pada repository tersebut.
4. Pilih menu **Pages** di sidebar sebelah kiri.
5. Pada bagian **Build and deployment**, ubah **Source** menjadi **Deploy from a branch**.
6. Pilih **Branch**: `main` dan folder `/ (root)`, lalu klik **Save**.
7. Tunggu sekitar 1–2 menit, lalu buka URL GitHub Pages yang muncul di bagian atas halaman dan bagikan link-nya kepada penerima kado.
