# Bukti akhir — Tahap 1A+, sudut pamer 3D (PRD v3)

Tahap 1A+ memperbaiki tujuh masalah di tabel "Hasil Tahap 1A" pada
`docs/PRD.md`. Tidak ada kegagalan otomatis PRD v3 yang tersisa. Rapor
visual naik dari 1,9 (1A, dinilai ulang dengan aturan v3) menjadi 2,35,
tanpa kategori di bawah 2. Semua bukti diambil dengan SwiftShader (tanpa
GPU), jadi angka fps di sini bukan bukti.

## Cara membuka

- `npm run build`, lalu sajikan `dist/` lewat server lokal (misalnya
  `python3 -m http.server -d dist`) dan buka `showcase3d.html`.
- Main: WASD untuk gerak, Shift untuk lari, J, Spasi, atau klik untuk
  menebas. V membuka Mode Lihat: kamera mundur ke bidikan lebar, roda tetikus
  untuk zoom (0,7–1,8), seret untuk menggeser, V lagi untuk kembali.
- `?q=low`: kualitas rendah, yaitu tanpa bloom, tanpa bayangan, dan rumput
  tinggal 35%.
- `?demo` memutar adegan berskrip. `?still&t=3.86&v=main` menahan satu
  momen. Kamera yang tersedia: `main`, `wide`, `hero`, `duel`.
- Model diputar sendiri-sendiri di `turntable3d.html?m=ronin&p=Idle_Loop@1&a=30`.
  Tambahkan `&still` agar halaman hanya menggambar saat diminta.

## Tujuh perbaikan

| No | Masalah 1A | Perbaikan | Bukti lulus |
| --- | --- | --- | --- |
| 1 | Ronin sekitar 1/10 tinggi layar | Kamera main kini mengikuti dari belakang Ronin, dengan offset (2,0; 1,85; 7,2) m dan FOV 42°. Bidikan lebar hanya ada di Mode Lihat (V). | Ronin 37–39% tinggi layar di kamera main (266–284 px dari 720), dan 39% di ponsel (331 px dari 844). Angka diukur dari semua verteks berpose lewat `__fw.heroShare()`. |
| 2 | Hampir separuh layar nyaris hitam | Cahaya hemisfer 1,0, cahaya isi 0,85, dan cahaya tepi 1,5 dari belakang tokoh. Warna kabut 0x1d2744, langit lebih terang, dan enam kartu kabut bercahaya di antara barisan pohon jauh. | Sel nyaris hitam (luma rata-rata < 14) tinggal 0–2,4% layar; di 1A 7–12%. Luma rata-rata 46–53 (1A: 33–39), kontras 67–94. |
| 3 | Roh dan tebasan pecah jadi putih penuh | Bloom 0,32 / 0,25 / ambang 1,0. Batas HDR 4, dulu 10. Emisi tepi roh dipotong separuh, jejak tebasan diredupkan, dan lampu roh jadi 2,4 + 2 × kilat. | Saat kontak, piksel ≥ 235 di ketiga kanal tinggal 0,02–0,05% layar (1A: 0,19–0,24%). Piksel ≥ 250: 0%. Kepala, mata, lengan, dan jubah roh terbaca di 03 dan 03b (bloom mati). |
| 4 | Tanah tengah datar abu-biru | Shader tanah kini berisi lumut, serasah di bawah momiji, tanah lembap, tengah jalan yang padat, dan tepi jalan yang gelap. Ada juga daun maple prosedural dua lapis tanpa segitiga, 40 kerikil di tepi jalan, dan 16 batu kecil. | Petak polos terbesar 2,3–6,9% layar (batas PRD 25%; 1A: 10,6%). Sel polos 8–27% layar (1A: 35–40%). |
| 5 | Daun maple seperti gumpalan merah berbintik | Tekstur kartu daun digambar di kanvas: 46 daun lima lobus bergerigi, dengan urat, gradasi merah tua ke jingga, dan celah transparan. Materialnya Lambert yang matte, jadi tidak ada kilau lavender. Daun sedikit tembus cahaya, dengan warna per pohon. | Tajuk terbaca sebagai siluet merah dari jauh di 01, 04, dan 05. |
| 6 | Label dan teks bawah terlalu kecil | Semua teks HUD ≥ 14 px di desktop: nama tempat 24–30 px, label 20 px, petunjuk 15 px. Petunjuk tombol disembunyikan di layar sentuh, pelat roh pindah ke kanan di ponsel, dan tidak ada teks debug. | Cek tata letak di 1280×720, 1366×768, 1920×1080, dan 390×844: tanpa tumpang tindih, tanpa teks terpotong. Huruf terkecil 14 px di desktop dan 12 px di ponsel. |
| 7 | Tangan seperti sarung; kuda-kuda putar terlalu lebar | Jari kulit setengah terbuka, dengan tekko gelap di punggung tangan. Pose tenang memakai Idle_Loop dengan pedang tersarung (gagang dan tsuba di pinggang kiri). Saat roh mendekat, pose berganti ke Sword_Idle dan pedang terhunus. | Render putar baru dari empat sudut dan dua close-up tangan. |

## Gerak yang ikut diperbaiki

- Ronin berganti dari tenang ke siaga dengan halus. Ia menghunus pedang saat
  roh berjarak di bawah 5,5 m atau saat menyerang, lalu menyarungkannya lagi
  setelah roh pergi.
- Cakar roh kini benar-benar mengenai Ronin. Jika Ronin ada di depan roh
  dalam jarak 1,7 m saat cakar mencapai 0,75 s, Ronin terhuyung (Hit_Chest
  dan dorongan mundur), dan layar bergetar kecil. Ini hanya reaksi, tanpa
  damage.
- Roh yang terlempar kini bangun lagi dengan klip LayToIdle. Klip ini baru
  diambil dari UAL 2 (CC0) dan pose awalnya sama dengan akhir Hit_Knockback.
  Pada tebasan ketiga, roh tetap rebah lalu larut.
- Satu bug campuran klip diperbaiki: jika klip yang sama muncul dua kali
  dalam crossfade, entri terakhir menimpa bobotnya, dan tokoh jatuh ke pose
  bind (berdiri kaku). Tes regresinya ada di `tests/actors.test.ts`.

## Tangkapan

Berkasnya ada di `out-fw/tahap1aplus/bukti/`. Metrik dihitung dengan rumus
`computePixelMetrics` dari threejs-qa-release. "Polos" dan "hitam" adalah
cek tambahan PRD v3 per sel 40 px: petak polos terbesar, dan sel yang
nyaris hitam.

| Berkas | Kamera dan keadaan | Ronin | Draw call | Segitiga | Entropi | Tepi | Kontras | Polos | Hitam |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01-main-tenang | main, bermain: awal, pedang tersarung | 39,2% | 120 | 294.352 | 6,81 | 0,61 | 81,6 | 3,0% | 0,3% |
| 02-main-siaga | main, bermain: roh mendekat, pedang terhunus | 39,4% | 119 | 293.428 | 6,89 | 0,61 | 83,9 | 2,8% | 0,5% |
| 03-main-tebasan | main, berskrip, kontak (t = 3,86 s) | 37,0% | 119 | 293.428 | 7,08 | 0,61 | 92,6 | 2,3% | 0,2% |
| 03b-main-tebasan-tanpa-bloom | sama, bloom mati | 37,0% | 106 | 293.415 | 7,04 | 0,62 | 88,6 | 2,3% | 0,2% |
| 04-lebar-mode-lihat | Mode Lihat, zoom 1 | 21,6% | 120 | 295.188 | 6,30 | 0,52 | 66,9 | 3,0% | 0% |
| 05-lebar-berskrip | lebar, berskrip, t = 2 s | 25,9% | 120 | 295.188 | 6,55 | 0,52 | 68,2 | 5,4% | 0,2% |
| 06-duel-tebasan | duel, berskrip, t = 3,84 s | 50,3% | 116 | 290.341 | 6,81 | 0,49 | 94,2 | 5,0% | 2,4% |
| 09-ponsel-390x844 | ponsel, bermain: awal | 39,2% | 112 | 282.335 | 6,72 | 0,56 | 88,3 | 2,6% | 0% |
| 10-ponsel-390x844-siaga | ponsel, bermain: roh mendekat | 39,4% | 112 | 283.171 | 6,80 | 0,56 | 92,2 | 3,2% | 0% |
| 11-main-kualitas-rendah | main, `?q=low` | 39,2% | 73 | 186.108 | 6,76 | 0,61 | 86,5 | 6,9% | 0,3% |

Semua tangkapan memakai 78–82 geometri, 73–85 tekstur, dan 38–54 program,
tanpa galat di konsol. Segitiga dihitung untuk seluruh bingkai, termasuk
pass bayangan.

## Rekaman gerak

Berkasnya `Rekaman gerak Tahap 1A plus.mp4`: 30 fps, 1280×720, dengan
keterangan fase di pojok. Jam halaman dimajukan per bingkai, bukan
dibekukan.

1. Main langsung, 15,5 s. Simulasi 60 Hz dengan input berskrip:
   - diam dan tenang (0 s);
   - jalan (0,8 s), lari (1,9 s), siaga dengan pedang terhunus (3,1 s);
   - kena cakar (5,3 s);
   - tiga serangan (5,6 s, 7,6 s, 9,7 s); roh terlempar dan bangun lagi
     dua kali;
   - roh rebah lalu larut (11 s);
   - Mode Lihat (13,5 s) dan zoom keluar (14,8 s).
2. Klip Ronin di meja putar, 9,7 s: diam, jalan, lari, serang, kena, dan
   roboh (Death01).

## Render putar Ronin

`Render putar Ronin 1A plus.jpg` menunjukkan pose tenang (Idle_Loop) dari
empat sudut, ditambah dua close-up tangan. Isinya:

- kuda-kuda selebar bahu;
- jari kulit dengan tekko;
- gagang merah dan tsuba keluar dari saya di pinggang kiri.

## Tabel gagal otomatis PRD v3

| Kegagalan | Hasil | Bukti |
| --- | --- | --- |
| Tokoh atau musuh dari silinder, bola, kotak, atau kerucut | Lolos | Ronin dan yūrei adalah manekin GLB berkerangka dengan pakaian loft berkulit. `SphereGeometry` hanya dipakai untuk kubah langit, dan `TorusGeometry` hanya untuk ukiran kecil di atap lentera. |
| Pohon kerucut, batu polihedron polos, lentera kotak | Lolos | Pinus dan momiji adalah model Quaternius dengan tajuk berlapis. Batu adalah model bertekstur. Ishidoro dimodel dengan bevel, atap melengkung, dan ukiran. |
| Gelap atau kabut menutupi bentuk kosong | Lolos | Sel nyaris hitam 0–2,4%. Latar jauh berisi pinus, punggung bukit, dan kabut bercahaya. Petak polos terbesar ≤ 6,9%. |
| Benda bercahaya pecah putih penuh | Lolos | Piksel ≥ 250 tetap 0% saat kontak, dan bentuk roh terbaca dengan atau tanpa bloom (03, 03b). |
| Tokoh kaku atau meluncur | Lolos | Rekaman menunjukkan diam, jalan, lari, serang, kena, dan roboh. Fase klip jalan dan lari maju sesuai kecepatan gerak (1,7 dan 3,6 m/s). Pose bind yang kaku saat crossfade sudah diperbaiki. Selip kaki belum diukur dengan angka. |
| Tokoh utama < 1/5 tinggi layar di kamera main | Lolos | 37–39% di kamera main, 39% di ponsel. Bidikan lebar (21,6–25,9%) hanya di Mode Lihat. |
| Teks debug atau HUD kotak statistik | Lolos | HUD berisi kartus tempat, pelat yūrei dengan tanda sisa tebasan, petunjuk tombol, dan tanda Mode Lihat. Label debug di halaman putar hanya muncul dengan `?debug`. |
| Elemen tumpang tindih atau teks terpotong | Lolos | Tidak ada di 1280×720, 1366×768, 1920×1080, maupun 390×844. Pelat roh yang menimpa nama tempat di ponsel sudah diperbaiki. |

## Rapor visual

"Sebelum" adalah tangkapan 1A yang dinilai ulang dengan aturan v3 dan tujuh
temuan PRD. Penilaian diri 1A dulu (2,3) terlalu murah hati.

| Kategori (padanan) | Sebelum | Sesudah | Bukti sesudah |
| --- | --- | --- | --- |
| Arah seni | 2 | 2,5 | Fantasi gelap Jepang dengan palet biru malam dan merah maple: torii, ishidoro, momiji, kasa, dan yūrei berjubah kubur. Proporsi alami, dan HUD emas Cinzel. |
| Pahlawan (Ronin) | 2 | 2,5 | Siluet berlapis dengan tangan berjari dan tekko. Ada keadaan tenang dan siaga (pedang tersarung atau terhunus), reaksi kena, dan tinggi 37–39% layar. Wajah masih manekin di bawah kasa. |
| Musuh (yūrei) | 2 | 2 | Bentuk khas peran: mendekat, mencakar yang mengenai, terlempar lalu bangun, rebah lalu larut. Cakar belum punya telegraf VFX, dan baru ada satu jenis musuh. |
| Interaksi (tebas untuk mengusir) | 2 | 2 | Tanda sisa tebasan di HUD, kilat, dan larut. Lentera dan torii belum bisa diinteraksi. |
| Dunia | 2 | 2,5 | Tiga lapis: depan gelap (rumput, pakis, batu), tengah (lumut, serasah, tepi jalan, kerikil, lentera), dan belakang (pinus dan kabut bercahaya). Petak polos ≤ 6,9%, entropi 6,3–7,1. |
| Material | 2 | 2,5 | Kartu daun maple bergambar, tanah berlapis di shader, kain Poly Haven, dan katana PBR. Torii dan lentera belum punya decal aus. |
| Cahaya | 1,5 | 2,5 | ACES dengan eksposur 1,45. Bulan sebagai kunci dengan bayangan 1024 yang mengikuti permainan, ditambah cahaya isi, tepi, hemisfer, dan lentera hangat. Sel nyaris hitam ≤ 2,4%, kontras 67–94. |
| VFX dan gerak | 2 | 2,5 | Jejak tebasan, hitstop, dan getar. Roh tidak lagi pecah putih (≥ 250: 0%). Ada pergantian kuda-kuda, terlempar lalu bangun, dan rebah lalu larut. Belum ada percikan atau gelombang kejut. |
| UI/HUD | 1,5 | 2 | Teks ≥ 14 px di desktop, tanpa tumpang tindih di empat ukuran, tanda Mode Lihat, dan tata letak ponsel. HUD baru baru datang di Tahap 2. |
| Bukti performa | 2 | 2 | Hitungan renderer di setiap tangkapan, tabel anggaran, dan mode kualitas rendah. Belum ada fps dari GPU sungguhan. |

Rata-rata sebelum 19/10 = 1,9. Rata-rata sesudah 23,5/10 = 2,35. Semua
kategori ≥ 2.

## Anggaran

| Butir | Hasil | Batas PRD v3 |
| --- | --- | --- |
| Draw call | 112–120 (rendah: 73) | ≤ 150 |
| Segitiga per bingkai, termasuk pass bayangan | 282–295 ribu (rendah: 186 ribu) | ≤ 300 ribu |
| Lampu berbayangan | satu (bulan), 1024 px, kotak ±9 m yang mengikuti permainan | satu, 1024 px |
| Tekstur | kain dan katana 512 px; alam dan tanah 1024 px; kartu daun 512 px | ≤ 1024 |
| Pixel ratio | ≤ 1,5 | ≤ 2 |
| `assets3d/` | 6,74 MB | ≤ 20 MB |
| `dist/` tanpa `assets3d/` dan ZIP | 5,11 MB (4,87 MiB), termasuk `prototype3d.js` usang 0,53 MB yang menunggu izin hapus | ≤ 5 MB |
| Kualitas rendah | bloom mati, bayangan mati, rumput 35% | bloom, bayangan, dan rumput padat mati |

## Kelemahan yang masih ada

- Belum diuji di GPU sungguhan, jadi 60 fps belum terbukti.
- Dihitung dalam MB desimal, `dist/` tanpa aset 3D 0,11 MB di atas batas.
  Menghapus `prototype3d.js` yang usang (ada di rencana hapus) akan
  menurunkannya ke 4,58 MB.
- Wajah Ronin masih wajah manekin di bawah kasa, dan kain belum berkerut.
- Cakar yūrei belum punya telegraf VFX. Baru ada satu jenis musuh, dan
  kena cakar belum mengurangi nyawa.
- Belum ada kendali sentuh. Di ponsel, petunjuk tombol disembunyikan.
- Mode 3D belum tersambung ke simulasi game Glyph. Aturan main dan format
  simpanan tidak disentuh.

## Arsip: Tahap 1A (PRD revisi 2)

Sudut pamer ini berisi Ronin, satu yūrei, torii, lentera batu, dan tanah.
Kedua tokoh adalah GLB bertekstur dan berkerangka. Sudut ini bisa dimainkan
dengan input nyata dan lolos rapor visual dengan rata-rata 2,3 tanpa
kegagalan otomatis. Semua bukti diambil dengan SwiftShader (tanpa GPU),
jadi angka fps belum bisa dijadikan bukti.

### Cara membuka

- `npm run build`, lalu sajikan `dist/` lewat server lokal (misalnya
  `python3 -m http.server -d dist`) dan buka `showcase3d.html`.
- Main: WASD untuk gerak, Shift untuk lari, J, Spasi, atau klik untuk menebas.
  Roh mendekat dan mencakar. Tiga tebasan membuatnya larut, lalu ia kembali
  dari gerbang.
- `?demo` memutar adegan berskrip.
- `?still&t=3.84&v=duel` menahan satu momen (kamera `main`, `hero`, `duel`).
- Model diputar sendiri-sendiri:
  - `turntable3d.html?m=ronin&p=Sword_Idle@0.5&a=90`
  - `turntable3d.html?m=yurei&p=Zombie_Idle_Loop@0.4&a=90`

### Apa yang dibangun

| Bagian | Berkas | Isi |
| --- | --- | --- |
| Pakaian berkerangka | `src/view3d/garb.ts` | loft dari tabel ukuran manekin (kimono, lengan lebar bersaku, hakama berlipat, obi, tali emas, kerah "y", pembungkus kepala, kasa, rambut, helai, kertas dahi), dibobotkan ke kerangka sendiri, digabung per material |
| Tokoh | `src/view3d/actors.ts` | Ronin (UAL 1) dan yūrei (manekin perempuan UAL 2), material kain Poly Haven, shader roh (rim, larut, cahaya kena), lapisan peredam pose zombie |
| Adegan | `src/view3d/showcase.ts` | medan, jalan batu, torii, ishidoro, momiji, pinus, punggung bukit, langit berbulan, kabut, daun gugur, kunang-kunang, bara; pass penjaga HDR, bloom, grade; dua penggerak (berskrip, main 60 Hz); HUD |
| Tes | `tests/garb.test.ts` | normal loft menghadap luar, bobot kulit utuh, profil kasa, keacakan berbenih |

Asal dan lisensi setiap aset tercatat di `licenses/assets3d.md`. Semuanya
CC0 dan tidak ada yang perlu masuk login.

### Tangkapan (1280×720)

Metrik dihitung dengan rumus `computePixelMetrics` dari skill
threejs-qa-release, yaitu grid luminansi 160×90.

| Berkas | Kamera dan keadaan | Draw call | Segitiga | Entropi | Tepi | Kontras |
| --- | --- | --- | --- | --- | --- | --- |
| 01-main-tenang | main, t = 2 s | 113 | 295.892 | 5,61 | 0,416 | 64,6 |
| 02-hero-tenang | hero, t = 2 s | 110 | 290.805 | 6,69 | 0,512 | 115,5 |
| 03-duel-tebasan | duel, t = 3,84 s | 110 | 290.527 | 5,99 | 0,420 | 104,3 |
| 04-main-tebasan | main, t = 3,86 s | 113 | 295.892 | 5,81 | 0,430 | 82,0 |
| 05-main-berjalan | main, bermain: W 75 langkah | 113 | 295.892 | 5,61 | 0,435 | 69,4 |
| 06-main-kena | main, bermain: tebasan pertama kena | 113 | 295.892 | 5,83 | 0,450 | 79,3 |
| 07-main-roh-larut | main, bermain: tebasan ketiga, roh larut | 113 | 295.892 | 5,75 | 0,441 | 72,4 |

Semua tangkapan memakai 75 geometri, 86 tekstur, dan 52 program. Tidak ada
galat di konsol.

### Rekaman gerak

Rekaman berdurasi 13 detik pada 30 fps. Jam halaman dimajukan per bingkai,
bukan dibekukan.

1. Sesi bermain dengan input berskrip: jalan, tiga tebasan, roh larut,
   lalu bergerak ke samping.
2. Duel dari samping: angkat pedang, tebasan, kontak dengan hitstop, roh
   terpental.
3. Kamera main pada tebasan.

### Anggaran

| Butir | Hasil | Batas PRD |
| --- | --- | --- |
| Draw call | 110–113 | ≤150 |
| Segitiga per bingkai, termasuk pass bayangan | 290–296 ribu | ≤300 ribu |
| Tekstur | kain dan katana 512 px, alam dan tanah 1024 px | ≤1024 (pahlawan 2048) |
| `dist/` tanpa `assets3d/` dan ZIP | 4,86 MB | ≤5 MB |
| `assets3d/` (dimuat hanya di mode 3D) | 6,36 MB | ≤20 MB |

Optimasi dari pengukuran pertama: draw call turun dari 474 ke 113, dan
segitiga dari 1,11 juta ke 296 ribu. Caranya:

- bayangan lentera dibuang;
- torii dan lentera digabung per material;
- kit alam dirender dengan instancing;
- 11 model disederhanakan dengan meshoptimizer;
- tubuh manekin yang tertutup kain dipangkas;
- jumlah rumput dikurangi.

### Rapor visual

Belum ada skor "sebelum": prototipe Tahap 1 yang ditolak tidak diskor ulang.

| Kategori (padanan) | Skor | Bukti |
| --- | --- | --- |
| Arah seni | 2,5 | Tema kuil berbulan menentukan bentuk, bahan, dunia, umpan balik, dan HUD: jubah kubur ditutup kanan di atas kiri, hitai-kakushi, biru roh melawan jingga lentera, Cinzel emas. Daun momiji kit masih kotak-kotak dibanding tokoh. |
| Pahlawan (Ronin) | 2,5 | Siluet berlapis: kasa, kimono indigo, lengan lebar, obi merah bertali emas, kerah dengan kerah dalam putih, hakama berlipat, katana, saya. Ada rim, empat keadaan gerak, dan radius tabrak 0,35 m. Wajah dan tangan masih dasar manekin, dan kain halus tanpa kerut. |
| Musuh (yūrei) | 2 | Bentuk khas peran, reaksi kena, larut setelah tiga tebasan, lalu muncul lagi. Cakarnya tanpa telegraf VFX dan tanpa damage, dan baru ada satu jenis. |
| Interaksi (tebas untuk mengusir; lentera dan torii) | 2 | Keadaan interaksi terbaca lewat tanda di HUD, kilat, dan larut. Lentera dan torii sudah dimodel tetapi belum bisa diinteraksi di 1A. |
| Dunia | 2,5 | Latar depan (rumput, batu pijak, daun), tengah (lentera, torii, momiji, semak), dan belakang (pinus berkabut, punggung bukit, langit). Torii 4,6 m memberi skala. Entropi 5,6–6,7, tepi 0,42–0,51. Luas area baru radius sekitar 8,5 m. |
| Material | 2,5 | Lima kain Poly Haven dengan normal dan roughness, jerami, pernis hitam dan kuningan, katana PBR, tanah PBR, shader roh dan aura, bagian dalam kain digelapkan. Belum ada decal atau aus. |
| Cahaya | 2,5 | Tone mapping ACES dengan eksposur 1,45. Kunci bulan dengan bayangan 2048, hemisfer, isi dingin, lentera hangat, lampu roh biru, rim kain, kabut kedalaman, grade dan vinyet. Kontras 64,6–115,5. Tanpa SSAO, dan lentera tanpa bayangan. |
| VFX dan gerak | 2,5 | Urutan antisipasi (angkat, tanpa jejak), tebasan (jejak per sampel), kontak (hitstop 70 ms, kilat, getar, ledakan partikel), sesudahnya (terpental, larut), dengan bara dan daun terus bergerak. Belum ada percikan, gelombang kejut, atau partikel lembut. |
| UI/HUD | 2 | Kartus lokasi, pelat yūrei dengan tiga tanda sisa tebasan (keadaan nyata, animasi pecah, "terusir"), petunjuk kendali, safe-area, reduced-motion. Tanpa nyawa pemain, menu, atau kendali sentuh; UI lengkap ada di 1B. |
| Bukti performa | 2 | Hitungan renderer di setiap tangkapan, anggaran terpenuhi, strategi aset, dan angka sebelum/sesudah optimasi. Tanpa fps GPU sungguhan. |

Rata-ratanya 23/10 = 2,3, tidak ada kategori di bawah 2, dan tidak ada
kegagalan otomatis yang tersisa. Sudut ini bisa dimainkan dengan input
nyata, punya tangkapan main, dan punya diagnostik renderer.

### Kelemahan yang masih ada

- Belum diuji di GPU sungguhan, jadi 60 fps belum terbukti.
- Belum dicek di ponsel. Belum ada kendali sentuh.
- Dasar manekin: wajah polos (tertutup kasa dan rambut), tangan berbentuk
  sarung, kain tanpa kerut. Bahu kimono menggembung pada beberapa pose.
- Klip berjalan Ronin adalah jalan umum, bukan jalan berpedang.
- Daun momiji gaya kit terlihat kotak dari dekat.
- Aturan main dan simpanan game Glyph tidak disentuh. Mode 3D belum
  tersambung ke simulasi game.
