# Forsaken World · Bukti pengujian visual

## Lepas Roh

**19 Desember 2026** · [Bandingkan gerak dan jejak biru dalam dua mode](lepas-roh.webp).

Pilih **Putar demo** atau buka
`showcase3d.html?place=pond&tour&mode=ascii`. Kamera memperlihatkan dua
Gema dan sisa huruf selama 4,6 detik, kemudian memperlihatkan setiap elemen
selama 1,6 detik. Tiga detik terakhir memperlihatkan Lepas Roh. Demo
berulang setiap 14 detik. Tombol T mempertahankan putaran. Pilihan elemen
manual, E, J, P dan seretan kamera mengembalikan kendali kepada pemain.

Pada rekaman 15 Desember, detik 16–18 memperlihatkan tokoh berputar dan
jejak biru di atas rumput. Gerak tangan di sini memakai klip serangan
ronin dengan katana tersarung. Posisi tangan saat pelepasan dihitung pada
detik 0,5. Lintasan berakhir di torii, dengan sorot biru yang berpindah dan
riak yang menyebar di air. Sudut kamera dikoreksi agar ujung lintasan
tidak tertutup tombol demo pada layar 390×844. Gerak ini bersifat visual.

### Reproduksi dan anggaran

- Buka `showcase3d.html?still&hint&v=release&t=1.1&mode=ascii`.
  Gunakan `__fw.mode("3d")` dan `__fw.set(1.1,"release")` untuk membandingkan
  pose yang sama, atau `__fw.set(7.2,"tour")` untuk memeriksa Petir.
- Pada 1280×720, detik 1,1, 3D mencatat 87 draw call dan 253.457 segitiga,
  ASCII 88 dan 253.408. Tinggi ronin 36,3% layar. Entropi warna masing-masing
  6,11 dan 3,53 bit. Kepadatan tepi 0,607 dan 0,528. Rentang p95–p5
  luminans 112,4 dan 89,8.
- Delapan tangkapan 3D dan ASCII berisi gambar di 390×844, 1280×720,
  1366×768 dan 1920×1080. Pada potret, tangkapan 3D menunjukkan detik
  1,45 dan ASCII menunjukkan detik 1,1. Pada desktop, waktunya sama.
- Berkas luring lolos tes tombol C, J, T, pilihan manual, jeda duel,
  interaksi sentuh dan kualitas rendah tanpa permintaan HTTP atau galat
  konsol. TypeScript, build, format berkas yang diubah dan 136 tes lulus.
  Semua pengukuran dilakukan dengan SwiftShader. Kecepatan perangkat fisik
  dan penilaian pemilik proyek masih terbuka.

## Telaga Gema

**18 Desember 2026 · Pratinjau visual** · [Tampilan desktop dan ponsel](telaga-gema.webp)

Di dalam pratinjau, gunakan P untuk berpindah lokasi, T untuk beralih
tampilan, 0 untuk Roh, 1–4 untuk empat elemen, E untuk memanggil Gema dan H
untuk menyembunyikan antarmuka. Tombol 3D dan ASCII ada di kanan atas.
Jalankan `npm run build` lalu `node showcase-offline.mjs --preview` untuk
membuka versi luring dari `dist/Forsaken-World-Dua-Mode.html`.

### Perbandingan dengan rekaman

- Rekaman 7 Desember, sekitar detik 5–11. Dua sosok merah di depan ronin
  terlihat dari atas. Pada detik 1,50 sejak E ditekan, keduanya pecah
  menjadi partikel huruf. Kamera merapat ke caping dan kembali pada detik
  4,44. Untuk mengulang pada sudut yang sama, buka
  `showcase3d.html?still&v=echo&t=1&mode=ascii&hint` lalu gunakan
  `__fw.set(1.6,"echo")` dan `__fw.set(2.8,"echo")`.
- Rekaman 15 Desember, sekitar detik 3–16. Gelombang pada ujung jubah
  berwarna terang, lingkar caping, sulur api, garis petir, kristal es dan
  garis cahaya bergerak bersama pose. Kamera kedua merender pantulan
  karakter, Gema dan aura. Latar hutan tidak dirender ulang ke air.
- Karakter tetap menggunakan kerangka yang ada. Di telaga ia berdiri
  dalam animasi diam dan dapat dilihat dari berbagai sudut. Duel berjalan di
  Gerbang Roh. Kedua bayangan adalah efek visual. Pilihan elemen tidak
  mengubah hitungan tebasan atau berkas simpan kampanye.

### Hasil pengujian

Chromium WebGL 2 dengan SwiftShader. Hitungan per bingkai mencakup pantulan
dan pass akhir. Kolom terakhir menunjukkan persentase tinggi layar yang
ditempati ronin. Semua pasangan diambil pada sudut dan waktu yang sama.

| Adegan | Resolusi | Draw call 3D / ASCII | Segitiga 3D / ASCII | Tinggi |
| --- | --- | --- | --- | --- |
| Api | 1280×720 | 84 / 85 | 250.387 / 250.294 | 45,3% |
| Petir | 390×844 | 85 / 86 | 250.597 / 250.564 | 42,2% |
| Es | 1366×768 | 84 / 85 | 250.175 / 250.142 | 45,3% |
| Cahaya | 1920×1080 | 84 / 85 | 250.147 / 250.114 | 45,3% |
| Dua Gema | 390×844 | 86 / 87 | 254.883 / 254.830 | 24,0% |
| Duel, detik 3,84 | 1280×720 | 130 / 126 | 291.936 / 282.382 | 31,6% |

- Kedua belas tangkapan layar dengan HUD lolos uji piksel berisi gambar.
  Pemeriksaan memakai fungsi metrik yang diambil dari
  `inspect-threejs-canvas.mjs`. Pada 1280×720 di telaga, entropi warna,
  kepadatan tepi dan selisih luminans p95–p5 adalah 5,98 bit, 0,565 dan
  108,7 di 3D serta 3,46 bit, 0,487 dan 91,1 di ASCII.
- HTML lengkap diuji dengan jaringan dimatikan. Tidak ada permintaan HTTP
  atau galat konsol. Memulai dari ASCII, memilih tombol 3D lalu T, memilih
  kelima aura, memutar kamera, memanggil Gema, bergerak dan menebas di
  duel, serta kembali ke telaga mempertahankan posisi dan waktu duel
  selama jeda. Tombol berada dalam layar dan tidak bertumpuk pada ukuran
  780×536, 390×844, 844×390 dan 320×568 dengan emulasi sentuh.
- Kualitas rendah dan pengurangan gerak di 390×844, Es dalam 3D, memakai
  48 draw call dan 147.353 segitiga. Saat dua Gema muncul, angkanya 50 dan
  152.177. Kamera tetap di tempat. Angka ini tidak mengukur fps GPU.
- TypeScript, build dan 134 tes lulus. Tujuh tes tambahan mencakup batas
  air, kurva kamera, kepadatan partikel, gerak terbatas, kemunculan Gema,
  transisi dan pengulangan efek. Uji ponsel fisik dan persetujuan visual
  masih terbuka.

### Penilaian visual internal

Skor 0–3 bersifat subjektif. Kolom awal mengacu pada rapor ASCII Tahap 1B
di bawah dan [contoh Gerbang Roh](gerbang-roh-modes.webp).

| Kategori | Awal | Kini | Dasar penilaian |
| --- | --- | --- | --- |
| Arah seni | 2,5 | 2,5 | Siluet dan kontras dua mode terjaga |
| Ronin | 2,5 | 2,5 | Jubah dan tepi caping terbaca, wajah tetap sederhana |
| Musuh | 2,5 | 2,5 | Yūrei asli dipertahankan, Gema dekoratif |
| Interaksi | 2 | 2,5 | Ganti lokasi dan efek langsung dengan sentuhan atau papan ketik |
| Dunia | 2,5 | 2,5 | Tepian air, rumput dan lentera, area jelajah terbatas |
| Material | 2,5 | 2,5 | Motif kain, huruf dan pantulan figur |
| Cahaya | 2,5 | 2,5 | Satu bayangan bulan, sorot elemen, lentera hangat |
| VFX dan gerak | 2,5 | 2,5 | Aura melekat di tangan dan caping, pecahan huruf memudar |
| UI/HUD | 2 | 2,5 | Dua pilihan eksplisit dan lima ikon dengan nama |
| Bukti performa | 2 | 2 | Beban render tercatat, belum ada pengukuran GPU fisik |

## Riwayat Tahap 1B · Mode ASCII

Tahap 1B menambahkan Mode ASCII ke sudut pamer Gerbang Roh. Adegan, model,
cahaya, dan simulasinya sama dengan Mode 3D; yang berganti hanya material dan
pass akhir, jadi berganti mode tidak memuat ulang dunia. A-1 sampai A-6
dikerjakan, ditambah tombol pengganti mode sementara. Gerbangnya: tangkapan
3D dan ASCII berdampingan dari kamera yang sama, dan rekaman tebasan.

Putaran kedua (17 Desember) memperbaiki tiga kekurangan putaran pertama:
rapor 2,25 yang di bawah ambang 2,3, latar jauh yang tenggelam dalam gelap,
dan sisa kedip huruf. Semua bukti diambil dengan SwiftShader (tanpa GPU),
jadi angka waktu di sini hanya perbandingan, bukan fps.

## Cara membuka

- `npm run build`, sajikan `dist/` lewat server lokal, lalu buka
  `showcase3d.html`.
- Ganti mode dengan tombol T, tombol "3D | ASCII" di kanan atas, atau
  `?mode=ascii` di alamat. Dari konsol: `__fw.mode("ascii")`.
- `?still&t=3.86&v=main&mode=ascii` menahan satu momen di Mode ASCII. Kamera
  yang tersedia tetap `main`, `wide`, `hero`, dan `duel`.

## Cara kerjanya

- **Satu adegan, dua lapis.** Lapis 0 dijadikan huruf oleh satu pass layar
  penuh (`src/view3d/ascii.ts`). Pass ini membangun ulang posisi dunia tiap
  piksel dari kedalaman, mencari sel huruf di bidang yang paling dihadap
  permukaannya (triplanar), dan memilih huruf dari terang sel itu. Lapis 1
  digambar halus di atasnya dengan uji kedalaman terhadap adegan berhuruf:
  roh, api lentera, jejak tebasan, debu cahaya, daun gugur, rumput, dan
  tanda cakar.
- **Atlas.** 94 huruf cetak IBM Plex Mono (berkas yang sudah ada di proyek),
  sel 40×64 px, diurutkan menurut tinta tiap huruf: 10 tingkat terang × 8
  varian, untuk tiap jenis bahan (`buildRamp`, diuji di
  `tests/ascii.test.ts`). `AsciiEffect` tidak dipakai.
- **Huruf per bahan (baru).** Tiap bahan menulis jenisnya ke alfa citra
  adegan, lalu memakai bentuk hurufnya sendiri: kayu (batang pohon, torii)
  goresan `| / \ ( ) [ ]`, batu (batu, jalan, lentera) bentuk bulat dan
  kotak `( ) [ ] o c 0`, tanah bintik dan garis pendek `. , - = + *`,
  tanaman tanda daun `' " ^ v y w *`; tokoh dan sisanya memakai semua huruf.
  Di tiap tingkat terang, semua bahan memakai tinta yang sama (huruf
  terdekat dengan tinta huruf lengkap di tingkat itu), jadi bahan berbeda
  bentuk huruf, bukan berbeda gelap.
- **Ukuran sel tetap di dunia.** 15 cm pada jarak 4,5–9 m, separuhnya lebih
  dekat, dan dua kali lipat tiap oktaf lebih jauh, dengan peralihan halus.
  Huruf dekat tampak lebih besar. Mip huruf diambil dari laju bidang dunia,
  jadi tidak ada garis buram di batas oktaf.
- **Terang per huruf.** Satu nilai per sel: warna adegan di pusat sel,
  dirata-rata dari level mip seukuran huruf.
- **Ingatan per sel (baru).** Tiap bingkai menulis tingkat terang dan
  identitas sel (indeks kisi, bidang, ukuran) ke target kedua. Bingkai
  berikutnya membaca sel yang sama di pusat sel itu pada bingkai
  sebelumnya, dan memakai tingkat lamanya sampai terangnya bergeser hampir
  satu tingkat penuh (0,85). Getaran kecil tidak lagi mengganti huruf.
- **Tokoh.** Piksel Ronin ditandai sebagai jenis "tokoh". Pass huruf
  memberinya garis tepi terang dan menaikkan hurufnya ke abu sedang. Latar
  tidak diberi garis tepi.
- **Rumput dan daun.** Rumput berganti jadi goresan biru yang putus-putus
  sepanjang bilahnya dan bergoyang angin. Kartu daun maple dan semak
  berganti jadi huruf merah di sel dunia bidang kartu; kartu yang asli tetap
  memberi bayangan daun.
- **Latar jauh (baru, A-8 versi ringan).** Mulai 16 m, kabut mengubah
  permukaan jauh jadi taburan huruf samar berwarna biru, separuh selnya
  kosong. Punggung bukit memakai huruf tanah. Tiga lapis kini terbaca:
  goresan rumput dan tokoh di depan, tanah dan benda berhuruf di tengah,
  taburan huruf berkabut di belakang. Kabut adegan di Mode ASCII 0,25 kali
  kabut 3D.

## A-1 sampai A-6

| ID | Kebutuhan | Hasil | Bukti |
| --- | --- | --- | --- |
| A-1 | Huruf dari atlas sesuai terang cahaya, triplanar di ruang dunia, sel tetap | Lolos | Baris huruf mengikuti tanah, batu, torii, dan lentera di semua tangkapan. Uji identitas huruf mencatat huruf tiap sel dunia per bingkai. Saat kamera berputar di tempat 0,15° per bingkai, 1,13% sel berganti huruf per bingkai (0,81% di antara dua huruf yang terlihat). Saat kamera bergeser 2 cm per bingkai: 0,97% (0,68%). Putaran pertama: 4,0% dan 2,4%. Kontrol: semua huruf dikocok ulang pada kamera yang sama mengganti 49,6% sel, jadi ukurannya memang melihat pergantian. |
| A-2 | Warna huruf dari warna dasar yang diredam; latar nyaris hitam | Lolos | Piksel berwarna jelas (saturasi > 0,35) tinggal 9,3–12,5% layar di ASCII, dari 50–59% di 3D. Warnanya merah (daun dan tanda cakar), biru (rumput, roh, kabut jauh), dan hangat (lentera). |
| A-3 | Benda emisif tidak jadi huruf, diberi bloom | Lolos | Roh, api lentera, jejak tebasan, debu cahaya, dan tanda cakar digambar halus di atas huruf. Di badan roh, beda rata-rata antara 3D dan ASCII 6–18 dari 255, dan terang rata-ratanya 0,57–0,65 (skala 0–1 di tangkapan). Lihat `roh-dekat.png`. |
| A-4 | Rumput dan daun berupa kartu goresan huruf yang bergoyang | Lolos | Goresan rumput mengikuti panjang bilah dan bergoyang lebih kuat di ujung. Daun maple dan semak jadi huruf merah di bidang kartunya dan ikut bergoyang. |
| A-5 | Tepi siluet tokoh dipertegas | Lolos | Di salinan hitam-putih, tepi Ronin 2,5–4,1 kali lebih terang dari sekelilingnya (3D: 1,0–1,2). Berkasnya di `hitam-putih/`. |
| A-6 | Tanda tanah, HP, angka, dan UI tetap jelas | Lolos | Tanda cakar di tanah: sektor 100° di depan roh, terisi selama ayunan dan memudar setelah kena pada 0,75 s, sama di kedua mode. Piksel merahnya tumpang tindih (IoU) 94% antara 3D dan ASCII saat bermain dan 82% pada momen berskrip; selisihnya karena isian aditif jatuh di lantai yang lebih gelap. HUD adalah DOM yang sama di kedua mode. |

## Tangkapan berdampingan

Berkasnya ada di `out-fw/tahap1b/berdampingan/`: kiri Mode 3D, kanan Mode
ASCII, dari kamera dan keadaan yang sama. Keadaan digambar sekali, lalu
tiap mode menggambar keadaan itu.

| Berkas | Kamera dan keadaan | Draw call 3D / ASCII | Segitiga 3D / ASCII |
| --- | --- | --- | --- |
| main-2 | main, berskrip, diam | 119 / 116 | 293.428 / 284.466 |
| main-3.86 | main, berskrip, tebasan mengenai roh | 119 / 116 | 293.428 / 284.466 |
| duel-3.84 | duel, berskrip, saat kontak | 116 / 113 | 290.341 / 281.379 |
| wide-2 | lebar, berskrip | 120 / 117 | 295.188 / 286.226 |
| main-6.4 | main, berskrip, cakar roh dengan tanda di tanah | 120 / 117 | 293.468 / 284.506 |
| live-cakar | bermain lewat input, roh 0,45 s dalam ayunan cakar | 119 / 116 | 290.385 / 281.423 |
| ponsel-tegak | 390×844 sentuh, bermain, HUD | 112 / 108 | 282.335 / 270.673 |
| ponsel-datar | 844×390 sentuh, bermain, HUD | 120 / 117 | 294.352 / 285.390 |

Segitiga dihitung untuk seluruh bingkai, termasuk pass bayangan. Tanpa
galat konsol di semua tangkapan.

## Rekaman

- `Rekaman tebasan 3D dan ASCII.mp4` (12 s, 1920×540): main lewat
  input pada 60 Hz, 179 bingkai ditangkap 15 fps dan diputar 30 fps,
  3D dan ASCII berdampingan dari bingkai yang sama. Fasenya: diam, maju,
  siaga, cakar diayun dengan tanda di tanah, kena cakar, tiga tebasan, roboh
  dan larut. Ada juga versi ASCII saja, 1280×720.
- `Kamera bergeser 3D dan ASCII.mp4`: kamera bergeser 1,2 m ke samping
  dalam 2 detik pada satu momen yang ditahan, lalu kembali (untuk A-1).
  Versi ASCII saja juga ada.

## Mengganti mode

- Enam kali ganti mode dengan gambar ulang: 1–7 ms waktu kirim per ganti.
  Permintaan jaringan tetap 57, geometri 83, tekstur 93, program 68, jadi
  dunia tidak dimuat ulang.
- Tombol T, klik tombol, dan `?mode=ascii` diuji. Tombolnya 178×46 px,
  huruf 14 px, dengan `aria-pressed` dan label "Tampilan 3D; tekan untuk
  ganti". Tidak menimpa HUD lain di 1280×720, 1366×768, 1920×1080,
  390×844, dan 844×390.
- Satu bingkai yang benar-benar selesai di SwiftShader (gambar lalu baca 1
  piksel): 3D 2,9–3,0 s, ASCII 3,4–3,6 s; di perender CPU, Mode ASCII menambah sekitar 18%. Biaya di GPU belum diukur.

## Ukuran piksel Mode ASCII

| Berkas | Entropi | Tepi | Kontras | Warna dominan | Petak polos terbesar | Sel nyaris hitam |
| --- | --- | --- | --- | --- | --- | --- |
| main-2 | 3,47 | 0,58 | 102,9 | 0,59 | 8,5% | 42% |
| main-3.86 | 3,71 | 0,61 | 111,5 | 0,56 | 7,3% | 38% |
| duel-3.84 | 3,24 | 0,51 | 111,9 | 0,62 | 24,7% (langit) | 44% |
| wide-2 | 2,58 | 0,46 | 90,8 | 0,73 | 10,9% | 59% |
| main-6.4 | 3,61 | 0,59 | 111,7 | 0,58 | 8,7% | 41% |
| live-cakar | 3,91 | 0,64 | 123,5 | 0,53 | 5,7% | 30% |
| ponsel-tegak | 3,33 | 0,54 | 122,2 | 0,61 | 4,2% | 38% |
| ponsel-datar | 3,71 | 0,55 | 99,8 | 0,50 | 1,6% | 24% |

Entropi rendah dan warna dominan tinggi memang tujuan A-2 (dasar monokrom,
latar nyaris hitam), bukan adegan yang kosong. Buktinya: kepadatan tepi
0,46–0,64 dan kontras 91–124, dan salinan yang terangnya dinaikkan
(`terang-dinaikkan/`) masih penuh huruf di tanah, pohon, torii, dan batu.
Petak polos terbesar di bidikan duel adalah langit malam di atas pinus.

## Tabel gagal otomatis PRD v3 (Mode ASCII)

| Kegagalan | Hasil | Bukti |
| --- | --- | --- |
| Tokoh atau musuh dari silinder, bola, kotak, atau kerucut | Lolos | Model yang sama dengan Mode 3D. |
| Pohon kerucut, batu polihedron polos, lentera kotak | Lolos | Model yang sama; huruf mengikuti permukaan dan bahannya. |
| Gelap atau kabut menutupi bentuk kosong | Lolos | Salinan yang terangnya dinaikkan masih penuh huruf di setiap bentuk. Petak polos terbesar 1,6–24,7% (batas 25%); yang terbesar adalah langit. |
| Benda bercahaya pecah putih penuh | Lolos | Piksel ≥ 250 tetap 0% saat kontak di kedua mode. |
| Tokoh kaku atau meluncur | Lolos | Animasinya sama. Rekaman tebasan memperlihatkan diam, maju, serang, kena, dan roboh di Mode ASCII. |
| Tokoh utama < 1/5 tinggi layar di kamera main | Lolos | Kameranya sama: 37–39%. |
| Teks debug atau HUD kotak statistik | Lolos | HUD sama. Tombol mode sementara adalah sakelar dua bagian, bukan kotak debug. |
| Elemen tumpang tindih atau teks terpotong | Lolos | Diperiksa di lima ukuran (lihat Mengganti mode). |

## Rapor visual (Mode ASCII)

Dinilai pada tangkapan ASCII di atas, dibandingkan dengan anchor
kalibrasi. "Putaran 1" adalah nilai yang saya ajukan sebelumnya.

| Kategori (padanan) | Mode 3D (1A+) | ASCII putaran 1 | ASCII sekarang | Bukti |
| --- | --- | --- | --- | --- |
| Arah seni | 2,5 | 2,5 | 2,5 | Huruf menempel di dunia, kerapatan mengikuti terang, warna hanya untuk makna, dan tiap bahan punya bentuk huruf. Langit masih gelap polos. |
| Pahlawan (Ronin) | 2,5 | 2,5 | 2,5 | Garis tepi dan huruf abu sedang: tepi 2,5–4,1 kali sekelilingnya di hitam-putih. Tinggi tetap 37–39% layar. |
| Musuh (yūrei) | 2 | 2,5 | 2,5 | Roh halus dan bercahaya di atas huruf. Cakar punya telegraf di tanah, sama di kedua mode. Baru satu jenis musuh. |
| Interaksi (tebas untuk mengusir) | 2 | 2 | 2 | Tanda sisa tebasan di HUD, kilat, larut. Tidak berubah. |
| Dunia | 2,5 | 2 | 2,5 | Tiga lapis terbaca: taburan huruf berkabut di bukit dan tanah jauh, benda berhuruf di tengah, goresan dan tokoh di depan. Belum ada kolom huruf bangunan (benteng di Tahap 6). |
| Material | 2,5 | 2 | 2,5 | Bentuk huruf per bahan dengan tinta yang sama: kayu bergores, batu bulat dan kotak, tanah berbintik, tanaman bertanda daun, maple huruf merah, rumput goresan, benda bercahaya halus. |
| Cahaya | 2,5 | 2,5 | 2,5 | Kolam lentera padat dan terang, bayangan bulan jadi celah, bloom hanya pada benda bercahaya, kontras 91–124. |
| VFX dan gerak | 2,5 | 2,5 | 2,5 | Jejak tebasan halus, telegraf cakar (isi, kena, pudar), larut, rumput bergoyang. Partikel huruf (A-7) belum ada. |
| UI/HUD | 2 | 2 | 2 | HUD sama, ditambah tombol mode 44 px tanpa tumpang tindih di lima ukuran. |
| Bukti performa | 2 | 2 | 2 | Hitungan renderer di tiap tangkapan, biaya ganti mode, waktu SwiftShader per mode, dan uji kedip huruf. Belum ada GPU. |

Rata-rata Mode ASCII sekarang 23,5/10 = 2,35 (putaran 1: 2,25). Semua
kategori ≥ 2 dan rata-ratanya di atas ambang 2,3 PRD. Yang naik hanya
Dunia dan Material, masing-masing karena perubahan yang terlihat di
tangkapan (latar huruf berkabut, huruf per bahan).

## Anggaran

| Butir | Hasil | Batas PRD v3 |
| --- | --- | --- |
| Draw call | 3D 112–120, ASCII 108–117 | ≤ 150 |
| Segitiga per bingkai, termasuk pass bayangan | 3D 282–295 ribu, ASCII 271–286 ribu | ≤ 300 ribu |
| Tekstur baru | atlas huruf 640×384, tabel tingkat 10×48, dan dua target huruf seukuran layar (huruf RGBA16F dan ingatan sel RGBA8), sekitar 22 MB di 1280×720 | ≤ 1024 untuk tekstur gambar |
| Program shader | 55–63 di 3D, 68 setelah ASCII pernah dipakai | — |
| `dist/` tanpa `assets3d/` dan ZIP | 5,130 MB (4,89 MiB); Mode ASCII menambah sekitar 20 KB | ≤ 5 MB |

`dist/` masih 0,13 MB di atas batas desimal. Penyebabnya `prototype3d.js`
usang (0,53 MB) yang menunggu izin hapus sejak Tahap 0.

## Kelemahan yang masih ada

- Sisa kedip A-1: sekitar 1% sel berganti huruf per bingkai saat kamera
  bergerak. Hampir semuanya tanda samar di sel yang terbelah antara dua
  huruf, karena piksel di sel yang sama bisa membaca terang yang sedikit
  berbeda.
- Huruf di tokoh yang bergerak ikut "mengalir", karena selnya menempel di
  dunia, bukan di tubuh. Ini sifat cara ini.
- Langit tetap gelap polos. Di bidikan duel, langit di atas pinus jadi petak
  polos terbesar (24,7%, batas 25%).
- Dua target huruf memakan sekitar 22 MB memori grafis di 1280×720, lebih
  besar di layar beresolusi tinggi. Biaya Mode ASCII di GPU sungguhan dan
  di ponsel belum diukur.
- A-8 baru versi ringan (taburan huruf berkabut). Belum ada A-7, A-9, dan
  A-10 (partikel huruf, ukuran sel per kualitas, aksen kana).

## Arsip: Tahap 1A+, sudut pamer 3D (PRD v3)

Tahap 1A+ memperbaiki tujuh masalah di tabel "Hasil Tahap 1A" pada
`docs/PRD.md`. Tidak ada kegagalan otomatis PRD v3 yang tersisa. Rapor
visual naik dari 1,9 (1A, dinilai ulang dengan aturan v3) menjadi 2,35,
tanpa kategori di bawah 2. Semua bukti diambil dengan SwiftShader (tanpa
GPU), jadi angka fps di sini bukan bukti.

### Cara membuka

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

### Tujuh perbaikan

| No | Masalah 1A | Perbaikan | Bukti lulus |
| --- | --- | --- | --- |
| 1 | Ronin sekitar 1/10 tinggi layar | Kamera main kini mengikuti dari belakang Ronin, dengan offset (2,0; 1,85; 7,2) m dan FOV 42°. Bidikan lebar hanya ada di Mode Lihat (V). | Ronin 37–39% tinggi layar di kamera main (266–284 px dari 720), dan 39% di ponsel (331 px dari 844). Angka diukur dari semua verteks berpose lewat `__fw.heroShare()`. |
| 2 | Hampir separuh layar nyaris hitam | Cahaya hemisfer 1,0, cahaya isi 0,85, dan cahaya tepi 1,5 dari belakang tokoh. Warna kabut 0x1d2744, langit lebih terang, dan enam kartu kabut bercahaya di antara barisan pohon jauh. | Sel nyaris hitam (luma rata-rata < 14) tinggal 0–2,4% layar; di 1A 7–12%. Luma rata-rata 46–53 (1A: 33–39), kontras 67–94. |
| 3 | Roh dan tebasan pecah jadi putih penuh | Bloom 0,32 / 0,25 / ambang 1,0. Batas HDR 4, dulu 10. Emisi tepi roh dipotong separuh, jejak tebasan diredupkan, dan lampu roh jadi 2,4 + 2 × kilat. | Saat kontak, piksel ≥ 235 di ketiga kanal tinggal 0,02–0,05% layar (1A: 0,19–0,24%). Piksel ≥ 250: 0%. Kepala, mata, lengan, dan jubah roh terbaca di 03 dan 03b (bloom mati). |
| 4 | Tanah tengah datar abu-biru | Shader tanah kini berisi lumut, serasah di bawah momiji, tanah lembap, tengah jalan yang padat, dan tepi jalan yang gelap. Ada juga daun maple prosedural dua lapis tanpa segitiga, 40 kerikil di tepi jalan, dan 16 batu kecil. | Petak polos terbesar 2,3–6,9% layar (batas PRD 25%; 1A: 10,6%). Sel polos 8–27% layar (1A: 35–40%). |
| 5 | Daun maple seperti gumpalan merah berbintik | Tekstur kartu daun digambar di kanvas: 46 daun lima lobus bergerigi, dengan urat, gradasi merah tua ke jingga, dan celah transparan. Materialnya Lambert yang matte, jadi tidak ada kilau lavender. Daun sedikit tembus cahaya, dengan warna per pohon. | Tajuk terbaca sebagai siluet merah dari jauh di 01, 04, dan 05. |
| 6 | Label dan teks bawah terlalu kecil | Semua teks HUD ≥ 14 px di desktop: nama tempat 24–30 px, label 20 px, petunjuk 15 px. Petunjuk tombol disembunyikan di layar sentuh, pelat roh pindah ke kanan di ponsel, dan tidak ada teks debug. | Cek tata letak di 1280×720, 1366×768, 1920×1080, dan 390×844: tanpa tumpang tindih, tanpa teks terpotong. Huruf terkecil 14 px di desktop dan 12 px di ponsel. |
| 7 | Tangan seperti sarung; kuda-kuda putar terlalu lebar | Jari kulit setengah terbuka, dengan tekko gelap di punggung tangan. Pose tenang memakai Idle_Loop dengan pedang tersarung (gagang dan tsuba di pinggang kiri). Saat roh mendekat, pose berganti ke Sword_Idle dan pedang terhunus. | Render putar baru dari empat sudut dan dua close-up tangan. |

### Gerak yang ikut diperbaiki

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

### Tangkapan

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

### Rekaman gerak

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

### Render putar Ronin

`Render putar Ronin 1A plus.jpg` menunjukkan pose tenang (Idle_Loop) dari
empat sudut, ditambah dua close-up tangan. Isinya:

- kuda-kuda selebar bahu;
- jari kulit dengan tekko;
- gagang merah dan tsuba keluar dari saya di pinggang kiri.

### Tabel gagal otomatis PRD v3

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

### Rapor visual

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

### Anggaran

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

### Kelemahan yang masih ada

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

## 18 Desember 2026 · Lingkungan Gerbang Roh

[Perbandingan kamera utama](gerbang-roh-3d.webp) menempatkan 0142571 di atas
dan perubahan lingkungan di bawah, keduanya pada detik 0. Lihat juga
[kamera wide dan vista](gerbang-roh-wide.webp) pada detik 2 dan
[3D serta ASCII](gerbang-roh-modes.webp) pada awal perubahan lingkungan.
Setiap gambar sumber berukuran 1280×720.

| Kamera, mode | Draw call | Segitiga | Tinggi Ronin |
| --- | ---: | ---: | ---: |
| main 1280×720, 3D awal | 119 | 293.428 | 38,1% |
| main 1280×720, 3D baru | 129 | 293.268 | 32,5% |
| main 1280×720, ASCII | 126 | 284.306 | 32,5% |
| main 390×844, 3D detik 2 | 124 | 288.419 | 25,3% |
| wide 1280×720, 3D detik 2 | 129 | 293.268 | 25,9% |
| vista 1280×720, 3D detik 2 | 128 | 291.508 | 35,6% |

Di Chromium dengan SwiftShader, 13 tangkapan berisi gambar, termasuk kedua
mode pada 1280×720, 1366×768, 1920×1080 dan 390×844. Kamera utama 3D pada
1280×720 menghasilkan entropi 6,94 bit, kepadatan tepi 0,542 dan selisih
luminans persentil 95 dan 5 sebesar 90,6. Uji berkas luring mematikan
jaringan, menjalankan gerak dan tebasan, mengganti mode enam kali, mengubah
ukuran dan membuka kualitas rendah tanpa galat konsol. Klip 7,2 detik
berasal dari 108 bingkai adegan berskrip. Kecepatan putar klip tidak
mengukur kinerja GPU. Pengujian ponsel fisik dan persetujuan masih terbuka.

Pemeriksaan TypeScript, build dan 123 tes lulus, termasuk tiga tes baru di
`tests/approach.test.ts`. Verifikasi arsip Glyph juga lulus dengan peringatan
duplikasi berkas lisensi dua font. Demo luring dibuat terpisah.

## 18 Desember 2026 · Huruf dan efek benturan

[ASCII sebelum dan sesudah](gerbang-roh-ascii.webp) serta
[tebasan dan peringatan serangan](gerbang-roh-fx.webp) memakai kamera
`main` pada detik 0 dan 6,5 serta `duel` pada detik 3,9.

- Pada 1280×720, mode ASCII memakai 125 draw call dan 283.746 segitiga
  di awal, 112 dan 268.547 saat kontak, 125 dan 282.026 saat peringatan.
  Di 390×844, angkanya 120 dan 278.897 pada detik 2.
- Uji gerak di 960×540 menahan animasi di detik nol. Dari sel yang cocok
  antarbingkai dengan sedikitnya delapan sampel dan 75% suara seragam,
  0,21% berganti huruf saat kamera digeser 2 cm per langkah dan 0,45% saat
  diputar 0,15° per langkah. Masing-masing lima langkah. Pengacakan ulang
  sebagai kontrol mengubah 46,53%. Sebelum perubahan ASCII, angka gerak
  masing-masing 0,29% dan 0,46% dengan metode yang sama.
- Uji luring dengan jaringan dimatikan mencakup tombol T, klik tombol,
  enam pergantian, ukuran tegak dan kualitas rendah dengan pengurangan
  gerak. Tidak ada galat konsol. 127 tes lulus. Waktu GPU belum diukur.
