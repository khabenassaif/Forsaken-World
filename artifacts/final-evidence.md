# Bukti akhir — Tahap 1A, sudut pamer 3D (PRD revisi 2)

Sudut pamer ini berisi Ronin, satu yūrei, torii, lentera batu, dan tanah.
Kedua tokoh adalah GLB bertekstur dan berkerangka. Sudut ini bisa dimainkan
dengan input nyata dan lolos rapor visual dengan rata-rata 2,3 tanpa
kegagalan otomatis. Semua bukti diambil dengan SwiftShader (tanpa GPU),
jadi angka fps belum bisa dijadikan bukti.

## Cara membuka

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

## Apa yang dibangun

| Bagian | Berkas | Isi |
| --- | --- | --- |
| Pakaian berkerangka | `src/view3d/garb.ts` | loft dari tabel ukuran manekin (kimono, lengan lebar bersaku, hakama berlipat, obi, tali emas, kerah "y", pembungkus kepala, kasa, rambut, helai, kertas dahi), dibobotkan ke kerangka sendiri, digabung per material |
| Tokoh | `src/view3d/actors.ts` | Ronin (UAL 1) dan yūrei (manekin perempuan UAL 2), material kain Poly Haven, shader roh (rim, larut, cahaya kena), lapisan peredam pose zombie |
| Adegan | `src/view3d/showcase.ts` | medan, jalan batu, torii, ishidoro, momiji, pinus, punggung bukit, langit berbulan, kabut, daun gugur, kunang-kunang, bara; pass penjaga HDR, bloom, grade; dua penggerak (berskrip, main 60 Hz); HUD |
| Tes | `tests/garb.test.ts` | normal loft menghadap luar, bobot kulit utuh, profil kasa, keacakan berbenih |

Asal dan lisensi setiap aset tercatat di `licenses/assets3d.md`. Semuanya
CC0 dan tidak ada yang perlu masuk login.

## Tangkapan (1280×720)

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

## Rekaman gerak

Rekaman berdurasi 13 detik pada 30 fps. Jam halaman dimajukan per bingkai,
bukan dibekukan.

1. Sesi bermain dengan input berskrip: jalan, tiga tebasan, roh larut,
   lalu bergerak ke samping.
2. Duel dari samping: angkat pedang, tebasan, kontak dengan hitstop, roh
   terpental.
3. Kamera main pada tebasan.

## Anggaran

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

## Rapor visual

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

## Kelemahan yang masih ada

- Belum diuji di GPU sungguhan, jadi 60 fps belum terbukti.
- Belum dicek di ponsel. Belum ada kendali sentuh.
- Dasar manekin: wajah polos (tertutup kasa dan rambut), tangan berbentuk
  sarung, kain tanpa kerut. Bahu kimono menggembung pada beberapa pose.
- Klip berjalan Ronin adalah jalan umum, bukan jalan berpedang.
- Daun momiji gaya kit terlihat kotak dari dekat.
- Aturan main dan simpanan game Glyph tidak disentuh. Mode 3D belum
  tersambung ke simulasi game.
