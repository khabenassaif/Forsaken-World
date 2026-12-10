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
