# Forsaken-World
A CREATIVE GAME

## Chapter I — The Cursed Valley

Ekstrak paket, lalu buka **Forsaken-World.html** di Chrome atau Edge desktop. Game ini sudah menyertakan semua aset. Aktifkan akselerasi grafis untuk memakai WebGL2 jika didukung. Jika WebGL2 tidak tersedia, game memilih Canvas secara otomatis.

### Perjalanan pertama

1. Pilih **Permainan Baru**. Ikuti jalan ke utara melewati gerbang merah.
2. Dekati roh bertanda merah. Dua serangan ringan atau satu serangan berat mengalahkan satu roh. Karakter mengarah otomatis ke musuh terdekat dalam jangkauan.
3. Jika tanah memerah, keluar dari area sebelum garis peringatannya penuh. Sisakan stamina untuk menghindar. Tunggu sampai pemulihan aksi selesai agar stamina terisi lagi.
4. Dekati lentera emas saat aman lalu tekan **F**. HP, stamina, rasa kenyang, dan tiga ransum akan terisi. Perhatikan pesan **Checkpoint tersimpan**.
5. Bebaskan lima roh. Temukan berlian merah besar dan kalahkan Ash Guardian. Satu pola menyerang ke depan dan satu pola meliputi lingkaran penuh.

| Tombol | Aksi |
| --- | --- |
| WASD atau panah | Gerak dan arah menghindar |
| J / K | Serangan ringan / berat |
| Spasi | Hindar |
| E | Makan satu ransum |
| Q | Panggil dua Gema Ronin sementara dengan 40 stamina, jeda 18 detik |
| I | Buka tas untuk melihat ransum, senjata, XP dan souls |
| F | Istirahat dan simpan di lentera |
| Esc | Jeda / kembali |

Pilih **Latihan Gema** dari menu utama untuk melihat kemampuan ini melawan dua roh tanpa mengubah checkpoint. Menu **Pengaturan** menyediakan gerak kamera tenang bagi pemain yang sensitif terhadap pembesaran gambar. Pada layar sentuh, tombol **Gema Ronin** muncul di dekat tombol aksi.

**Penyimpanan lokal.** Pilih **Lanjutkan** untuk kembali ke checkpoint. Progres setelah checkpoint bisa hilang ketika gugur atau keluar ke menu. Game menyimpan progres saat awal permainan, saat menggunakan lentera dan setelah menang. IndexedDB menyimpan data pada profil browser dan alamat yang sama. Versi web dan versi offline memiliki simpanan terpisah. Beberapa browser membatasi IndexedDB untuk file lokal. Jika muncul pesan penyimpanan sesi, gunakan versi web untuk progres lintas sesi.

### Isi paket

Pertarungan memperhitungkan pohon, batu, dan tiang di antara penyerang dan target. Hit yang masuk membuat roh terhuyung sebentar. Ash Guardian mempertahankan ancang-ancang serangannya. Setiap level memberi bonus 4 damage katana. Musuh yang kehilangan jejak mundur mengikuti rutenya, terlindungi selama kembali, lalu pulih di tempat awal. Lentera memerlukan area aman dari musuh yang masih mengejar.

- **Forsaken-World.html** merupakan build S4 yang dapat dimainkan langsung.
- **Milestones** berisi tiga build pengujian mandiri. S1 menampilkan adegan dan hasil benchmark pada judul tab setelah 300 detik. S2 menguji duel satu roh. S3 memuat lima roh dan boss. Gunakan WASD, J, K, Spasi, E serta R untuk reset pada S2 dan S3.
- **docs** memuat catatan perubahan, laporan pengujian dan batas verifikasi.
- **src** memuat kode TypeScript dan antarmuka. **tests** memuat uji simulasi dan pemeriksaan browser.
- **licenses** memuat lisensi Three.js, Rapier, Cinzel dan IBM Plex Mono.

### Pengembangan

Gunakan Node.js 22 atau 24, npm, serta Python 3 untuk membuat paket ZIP. Dari direktori ini jalankan perintah berikut.

```sh
npm ci
npm run check
npm test
npm run build
python3 release.py
```

Host statis dapat menyajikan direktori dist. Untuk uji lokal gunakan `python3 -m http.server 8080 --directory dist` lalu buka localhost pada port 8080. Untuk uji browser buat checkpoint pada origin uji, salin tests/browser.html ke dist/qa.html, lalu buka jalur /qa.html pada origin yang sama. Keluarkan halaman QA sebelum publikasi.
