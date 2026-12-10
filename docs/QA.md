# Catatan perubahan dan pengujian v0.1.0

Kandidat uji Chapter I sesuai prioritas P0, 7 Desember 2026. Ketiga build pengujian dibuat dari modul yang sama dengan game utama agar seluruh tahap mendapatkan perbaikan terbaru. Lihat simulation.txt untuk log rinci.

| Tahap dan cakupan | Perubahan | Hasil |
| --- | --- | --- |
| S1 · FR-03, QA-06 | Medan berketinggian, pohon, rumput, gerbang, atlas IBM Plex Mono, instancing Three.js, kamera ortografis, shader kabut dan angin, tingkat detail berdasarkan jarak. | Adegan terlihat di Canvas. Uji tampilan WebGL2 masih terbuka. |
| S2 · FR-02, FR-04, FR-05, QA-01–03 | Simulasi 60 Hz, collider Rapier, gerak, duel, serangan ringan dan berat, pemulihan, stamina, menghindar, area bahaya, stun dan kematian. | Lulus untuk kecepatan diagonal, batas dunia, tabrakan, konsumsi stamina, satu hit per aksi, waktu aktif dan kebal, serta 12.000 tick input acak. |
| S3 · FR-06–07, QA-04 | Lima roh, pengejaran, Ash Guardian dengan dua pola, ransum, kelaparan, XP, souls, dan akhir Chapter I. | Simulasi selesai dari spawn sampai menang. Boss muncul sekali. Total 225 XP dan 75 souls, level 4. |
| S4 · FR-01, FR-08–09, QA-05 | Menu, HUD, peta, efek suara, sentuh dasar, preset kualitas, empat lentera, IndexedDB, lanjutkan, coba lagi. | Simulasi menolak posisi, skema, status quest dan hadiah tidak valid. Browser menampilkan konfirmasi permainan baru. Setelah pembatalan dan Lanjutkan, checkpoint memulihkan 1/5 roh, 25 XP dan 5 souls. |
| S4 · QA-07 | Jeda otomatis, penyesuaian ukuran layar, pemulihan gangguan grafis. | Lulus pada viewport 390 × 844 dan 960 × 545, event blur, event context loss sintetis, dan reload checkpoint. Gangguan GPU fisik belum diuji. |

## Benchmark S1

Chrome virtual, Canvas, grafis tinggi, 1363 × 936, kamera diam di gerbang awal, selama 300 detik. Tercatat 17.529 interval requestAnimationFrame. Median 59,88 FPS dan waktu frame persentil ke-95 sebesar 16,7 ms. FPS dihitung dari 1000 dibagi median interval dalam milidetik. Perangkat grafis fisik tidak tersedia untuk identifikasi. Hasil ini hanya berlaku untuk adegan uji. Belum ada pengukuran WebGL2 pada desktop referensi atau pengujian lima pemain baru. Gate rilis penuh masih terbuka.

## Keputusan desain

- UI berbahasa Indonesia dan arena 36 × 36 unit. Nilai pertarungan dipisahkan di src/balance.ts. Jendela aksi mengikuti tick 60 Hz.
- Lentera aman memulihkan HP, stamina, rasa kenyang dan persediaan. Saat memuat checkpoint, musuh yang dikalahkan tetap hilang dan musuh lain kembali ke lokasi dan HP awal.
- Canvas memakai proyeksi data dunia yang sama, memprioritaskan karakter di depan lanskap dan menggunakan rumput statis. Kedalaman GPU dan animasi angin tersedia pada jalur WebGL2. Preset rendah mengurangi kepadatan glyph dan menghilangkan pijar serangan.
- Game ini untuk pemain tunggal di browser. Kontrol sentuh bersifat eksperimental. APK, parry, crafting, area tambahan dan multiplayer mengikuti tahap pengembangan lanjutan dalam PRD.

## Perubahan v0.5.4 · 11 Desember 2026

Lanjutan dari kandidat uji v0.1.0 di atas. Seluruh pengujian di bawah dijalankan
pada sesi ini: `npm test`, `npm run check`, dan `npm run build`.

| Area | Perubahan | Alasan |
| --- | --- | --- |
| Build | `build.mjs` tidak lagi gagal saat `src/ronin-valley.webp` tidak ada. | `npm run build` sebelumnya berhenti dengan ENOENT, sehingga tidak ada build yang bisa dihasilkan dari repo bersih. |
| Beranda | Lembah dicat sendiri oleh kode dalam tiga lapis (latar, figur, latar depan) dan dikamerai sebagai bidang parallax terpisah di `src/valley.ts`. | Tanpa berkas lukisan, tombol "Lihat lembah" disembunyikan dan seluruh fitur jelajah 2.5D mati. Sekarang hidup tanpa aset wajib, dan berkas lukisan tetap dipakai bila disediakan. |
| Beranda | Lukisan dicat mengikuti rasio bingkainya, bukan rasio jendela. | Pada potret 390 × 844 lukisan terpotong parah dan kepala ronin hilang. |
| Beranda | Repaint hanya saat rasio berubah, dan ditunda 180 ms. | Sebelumnya setiap event resize mengulang ratusan ribu sapuan kuas. |
| UI | Tombol "Lihat lembah" pindah ke sudut kanan atas pada potret. | Sebelumnya menumpuk dengan tombol alat di kiri atas, lalu menabrak judul. |
| Pertarungan | Buffer input naik dari 0,12 ke 0,28 detik. | Recovery serangan ringan 0,4 detik dan berat 0,75 detik, sehingga tekanan tombol di tengah recovery hilang tanpa umpan balik. |
| Pertarungan | Recovery serangan dapat dibatalkan dengan menghindar; active frame tidak. | Telegraph musuh yang tiba saat recovery sebelumnya tidak bisa dijawab sama sekali. |
| Pertarungan | Musuh yang kehilangan garis pandang mencari posisi terakhir selama 1,6 detik sebelum pulang. | Lembah berisi 400 rintangan; satu batang pohon di antara musuh dan pemain mengakhiri pertarungan dan memulihkan HP musuh sepenuhnya. |
| Progres | Souls dapat ditempa menjadi boon permanen di lentera: asah katana (8, 14, 22) dan perbesar kantung (10, 18). | Souls terkumpul, tersimpan dan ditampilkan, tetapi tidak pernah mengubah keadaan permainan. |
| Simpanan | Skema naik ke v2 dengan `spent`, `edge`, `pouch`; v1 diangkat otomatis. | Validasi tetap ketat: souls harus sama dengan hasil dikurangi yang dibelanjakan, dan harga boon harus cocok. |

Tes bertambah dari 34 menjadi 40, mencakup buffer input, pembatalan recovery,
kesabaran musuh di balik rintangan, penempaan boon, penolakan simpanan yang
diubah, dan pengangkatan simpanan v1.

Belum berubah: pengukuran WebGL2 pada perangkat grafis fisik dan uji lima pemain
baru. Gate rilis penuh masih terbuka.

### Kontrol sentuh · 11 Desember 2026

| Area | Perubahan | Alasan |
| --- | --- | --- |
| Sentuh | Tombol aksi dipicu `pointerdown`, bukan `click`. | `click` baru menyala saat jari diangkat, sehingga setiap serangan terasa terlambat. Diverifikasi: stamina turun 100 ke 85 selagi jari masih menempel. |
| Sentuh | Tombol menekan terlihat: mengecil, latar lebih terang, tepi emas, lalu pulih saat dilepas. | Sebelumnya tidak ada umpan balik sama sekali saat ditekan. |
| Sentuh | Aktivasi papan ketik dan teknologi bantu tetap jalan lewat `click` dengan `detail === 0`, jadi tidak ada penekanan ganda. | Mengganti `onclick` begitu saja akan mematikan akses papan ketik. |
| UI | Tombol jeda 42 menjadi 46 piksel pada perangkat sentuh. | Di bawah ambang target sentuh 44 piksel. |
| UI | Satuan jarak diikat ke angkanya dengan spasi tanpa putus. | "9 m" terpecah dua baris di layar 390 piksel. |

Diverifikasi di viewport 390 x 844 dengan sentuh aktif: tanpa error konsol, tanpa tumpang tindih antar tombol, dan jarak antar target sentuh minimal 10 piksel.
