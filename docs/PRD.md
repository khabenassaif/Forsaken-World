# PRD Forsaken World v3: dua mode tampilan, UI baru, skill gratis

16 Desember 2026 · ALFIRAAAAA

> Dokumen ini menggantikan PRD versi 2 (riwayatnya ada di git). Disalin
> sebagai Markdown dari dokumen Claude "PRD Forsaken World v3", revisi dengan
> Mode ASCII (16 Desember 2026), lalu dicocokkan kata per kata dengan ekspor
> PDF-nya (v3.1, 17 Desember 2026): isinya sama. Tautan dan diagram arsitektur
> diambil dari PDF itu. Salinan dari PDF sebelumnya ada di riwayat git.

## Ringkasan

Targetnya: seluruh game Forsaken World punya dua mode tampilan, Mode 3D dan
Mode ASCII (gaya akun ztryfu), yang bisa diganti kapan saja, plus UI baru
untuk semua layar. Semua alat dan skill di dokumen ini gratis; tidak ada yang
meminta kredit atau langganan.

Keputusan utama:

1. Tahap 1A (sudut pamer Gerbang Roh) menjadi patokan mutu Mode 3D. Semua
   tempat lain harus setara atau lebih baik.
2. Mode ASCII memakai adegan 3D yang sama dengan material huruf, bukan
   renderer terpisah. Glyph lama tinggal sebagai cadangan.
3. Tokoh memakai model berkerangka dengan animasi. Bentuk dasar sebagai
   tokoh atau pohon tetap dilarang.
4. Aset hanya dari sumber CC0 atau gratis tanpa kredit: Quaternius, Sand3D,
   Poly Haven, Mixamo, dan model buatan sendiri.
5. Urutan kerja: perbaiki 1A, sudut pamer ASCII, mockup UI, UI di game,
   pengalih mode, dunia penuh, tokoh dan tarung, lalu rilis.
6. Tiap tahap berhenti di gerbang persetujuan Anda, dengan screenshot dan
   rekaman sebagai bukti.

Dokumen ini menggantikan [PRD versi 2](https://claude.ai/artifact/T4KK8ErQW2wR3LvCJhMSnU). Prompt asal Anda terpotong setelah
"sebelum aku"; yang tercakup hanya bagian yang terbaca.

## Hasil Tahap 1A

Tahap 1A jauh lebih baik dari Tahap 1 dan sudah lolos aturan gagal otomatis
soal tokoh. Sebelum jadi patokan, masih ada tujuh perbaikan (Tahap 1A+).
Penilaian ini dari tangkapan layar 16 Desember; videonya belum saya putar,
dan kodenya belum ada di GitHub.

Yang sudah bagus:

- Ronin (caping, kimono biru, obi merah) dan roh (kimono putih, rambut
  panjang) adalah model sungguhan, dengan render putar.
- Torii merah, lentera batu yang menyala, maple merah, pinus, jalan batu, dan
  rumput bertekstur.
- Cahaya bulan dingin dengan lentera hangat, bayangan, dan busur tebasan yang
  terbaca.

| No  | Masalah yang terlihat                                                      | Perbaikan                                                                | Lulus bila                                                         |
| --- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| 1   | Di bidikan lebar, Ronin hanya sekitar sepersepuluh tinggi layar            | Kamera main lebih dekat; bidikan lebar hanya untuk Mode Lihat            | Ronin minimal seperlima tinggi layar di 1280×720                   |
| 2   | Hampir separuh layar nyaris hitam                                          | Tambah cahaya pengisi dan cahaya tepi; latar jauh diberi kabut bercahaya | Saat terang dinaikkan, tidak ada area kosong; siluet tokoh terbaca |
| 3   | Roh dan tebasan pecah jadi putih penuh di bidikan aksi                     | Batasi kekuatan bloom dan emisi; pakai tone mapping ACES                 | Bentuk roh tetap terlihat saat menebas                             |
| 4   | Tanah tengah datar abu-biru polos                                          | Campur lumut, daun gugur, tepi jalan, batu kecil                         | Tidak ada petak polos lebih dari seperempat layar                  |
| 5   | Daun maple tampak seperti gumpalan merah berbintik                         | Kartu daun bertekstur transparan, warna bergradasi                       | Bentuk tajuk terbaca dari jauh                                     |
| 6   | Label "Gerbang Roh" dan baris teks di bawah layar terlalu kecil            | Ganti dengan HUD baru di Tahap 2; teks debug disembunyikan               | Teks minimal 14 px di desktop                                      |
| 7   | Tangan Ronin seperti sarung bulat; kuda-kuda di render putar terlalu lebar | Model tangan berjari sederhana; pose diam yang wajar                     | Dinilai lewat render putar baru                                    |

Anda yang memutuskan apakah 1A+ cukup lewat screenshot baru, atau 1A dianggap
lulus sekarang dan perbaikan ini masuk Tahap 3.

## Tujuan dan batasan

Satu game, dua tampilan, satu UI. Aturan main tetap di simulasi yang sama,
jadi berganti mode tidak mengubah apa pun selain gambar.

Kondisi awal (16 Desember): v0.24.0 ada di branch `claude/chapter-i-polish`,
21 commit di depan `main`. Isinya lembah dengan lima roh dan Ash Guardian,
lalu Benteng Kabut dengan pemanah roh dan Daimyo; tiga petarung (Ronin, Biksu,
Kunoichi) dan empat elemen senjata. 105 tes lulus, typecheck bersih, build
berhasil.

Tujuan:

1. Pemain memilih Glyph atau 3D dan bisa berpindah di tengah permainan tanpa
   kehilangan progres.
2. Mode 3D mencakup seluruh game, dari lembah sampai Daimyo, dengan mutu
   setara 1A+.
3. Semua layar UI memakai satu sistem desain baru di kedua mode.
4. Tidak ada biaya: aset, alat, dan skill gratis.

Di luar cakupan:

- Mengubah aturan main, angka keseimbangan, atau format simpanan.
- Multiplayer, APK, area baru, atau bos baru.
- Menyalin aset, karakter, atau tata letak persis dari gambar referensi.
- Ganti teknologi. Tetap TypeScript, three.js 0.180, Rapier, dan esbuild,
  tanpa React.

| Ukuran berhasil         | Target                                                                         |
| ----------------------- | ------------------------------------------------------------------------------ |
| Mutu visual             | Tiap area lulus standar visual dan Anda setujui                                |
| Progres saat ganti mode | HP, posisi, musuh, quest, dan waktu sama persis                                |
| Tes simulasi            | 105 tes lama tetap lulus, ditambah tes baru                                    |
| Kecepatan Mode 3D       | ≥ 60 fps di laptop ber-GPU terintegrasi, ≥ 30 fps di ponsel menengah           |
| Mode Glyph              | Tidak lebih lambat dari sekarang                                               |
| Tata letak              | Tidak ada elemen saling menutupi di 1280×720, 1366×768, 1920×1080, dan 390×844 |
| Ukuran unduhan          | Game tanpa aset 3D ≤ 5 MB; aset 3D terpisah ≤ 20 MB                            |

Angka kecepatan dan ukuran adalah usulan; ubah bila tidak cocok.

## Standar visual dan gerbang mutu

Setiap hasil yang diajukan harus lolos semua baris gagal otomatis dan rapor
visual dulu. Satu saja gagal berarti belum boleh diajukan.

| Gagal otomatis                                            | Syarat lulus                                                   |
| --------------------------------------------------------- | -------------------------------------------------------------- |
| Tokoh atau musuh dari silinder, bola, kotak, atau kerucut | Model berkerangka dengan tekstur                               |
| Pohon kerucut, batu polihedron polos, lentera kotak       | Benda besar punya bentuk dan tekstur sendiri                   |
| Gelap atau kabut menutupi bentuk yang kosong              | Saat terang dinaikkan, bentuk dan tekstur tetap ada            |
| Benda bercahaya pecah jadi putih penuh                    | Bentuk tetap terbaca di dalam cahaya                           |
| Tokoh diam kaku atau meluncur                             | Rekaman menunjukkan diam, jalan, lari, serang, kena, dan roboh |
| Tokoh utama terlalu kecil di kamera main                  | Minimal seperlima tinggi layar di 1280×720                     |
| Teks debug atau HUD berupa kotak statistik                | HUD bergaya game, debug disembunyikan                          |
| Elemen saling menutupi atau teks terpotong                | Bersih di 1280×720 dan 390×844                                 |

Aturan tampilan Mode 3D:

- **Gaya.** Dark fantasy Jepang yang bergaya, proporsi wajar. Bukan chibi,
  bukan low-poly polos. 1A+ adalah contoh acuannya.
- **Cahaya.** Bulan dingin sebagai cahaya utama, cahaya tepi di belakang
  tokoh, lentera hangat, bayangan lembut, tone mapping ACES.
- **Palet per area.** Lembah: biru malam dan merah maple. Benteng Kabut: abu
  dingin dan oranye bara. Area bos: kontras paling tinggi.
- **Kedalaman.** Tiga lapis: depan gelap, tengah tempat main, latar jauh
  berkabut.
- **Efek.** Bloom hanya pada benda bercahaya, bara melayang, vignette, koreksi
  warna.

Cara menilai:

- **Rapor.** 10 kategori (0 sampai 3) dari `visual-scorecard.md` milik
  `threejs-aaa-graphics-builder`, dibandingkan dengan tiga gambar
  kalibrasinya. Lulus bila tiap kategori minimal 2 dan rata-rata minimal 2,3.
- **Bukti.** Screenshot 1280×720 ukuran penuh dan rekaman gerak pendek dari
  perangkat ber-GPU. Angka fps dari browser tanpa GPU tidak dipakai.
- **Keputusan.** Skor agen hanya saringan; persetujuan Anda yang menentukan.

## Sumber aset tanpa biaya

Semua aset berasal dari sumber CC0 atau gratis tanpa kredit. Yang tidak ada
di paket dibuat sendiri di Blender dari bahan yang sama, supaya gayanya
seragam dengan 1A.

| Sumber                                                                                                                                                                                                      | Dipakai untuk                                                                               | Biaya dan lisensi                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) dan [Modular Character Outfits Fantasy](https://quaternius.com/packs/modularcharacteroutfitsfantasy.html) | Badan dasar semua tokoh manusia                                                             | Versi standar gratis, CC0                                                 |
| Quaternius Universal Animation Library [1](https://quaternius.itch.io/universal-animation-library) dan [2](https://quaternius.itch.io/universal-animation-library-2)                                        | Diam, jalan, lari, serang, kena, roboh                                                      | Versi standar gratis, CC0                                                 |
| [Mixamo](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html)                                                                                                                                        | Rig otomatis dan animasi tambahan                                                           | Gratis dengan akun Adobe; file mentah tidak boleh disebarkan              |
| [Sand3D](https://github.com/Sandflow-ai/sand3d) dan [dataset Sandflow](https://huggingface.co/collections/Sandflow/sand3d) ([explorer](https://huggingface.co/spaces/Sandflow/sand3d-explorer))             | Benda dan alam sebagai program Python: torii, lentera, batu, pohon, tanaman, bagian benteng | Library Apache-2.0; dataset CC BY 4.0, wajib mencantumkan kredit Sandflow |
| [Poly Haven](https://polyhaven.com/license)                                                                                                                                                                 | Tekstur tanah, batu, kayu, langit malam (HDRI)                                              | CC0                                                                       |
| [Blender](https://www.blender.org/)                                                                                                                                                                         | Caping, jubah, zirah, kabuto, senjata yang menempel di tokoh                                | Gratis, open source                                                       |

Uji Sand3D pada 16 Desember:

- `pip install sand3d` di Python 3.13 ikut memasang Blender (bpy 5.2),
  sekitar 1 GB. Berjalan di CPU, tanpa GPU dan tanpa kredit.
- Dua program "torii dan lentera batu" dari dataset `sand3d-nature` langsung
  jadi GLB. Versi stylized: 3.388 sisi, 0,6 detik, 373 KB. Versi realistic:
  228.417 sisi, 2,7 detik, 27,5 MB, hampir semuanya rumput.
- Hasilnya bentuk dengan warna polos, tanpa peta tekstur. Sebelum dipakai:
  buang rumput bawaan (game memakai rumput instanced sendiri), ganti warna,
  tambah tekstur Poly Haven atau material huruf.
- Cocok untuk Mode ASCII, karena material huruf hanya butuh bentuk dan warna
  dasar.
- Tidak untuk tokoh: sambungannya engsel benda, bukan kerangka tubuh.
- Agen bisa menulis program Sand3D sendiri dari [docs/api.md](https://github.com/Sandflow-ai/sand3d/blob/main/docs/api.md), jadi benda baru
  tidak perlu Blender MCP. Blender MCP tinggal untuk barang yang menempel di
  tubuh tokoh.

Rencana aset per peran:

| Peran         | Jalur                                                                                           | Status       |
| ------------- | ----------------------------------------------------------------------------------------------- | ------------ |
| Ronin         | Model 1A, diperbaiki tangan dan pose                                                            | Ada          |
| Roh           | Model 1A                                                                                        | Ada          |
| Biksu         | Badan dasar + jubah, kasa, tongkat dibuat di Blender                                            | Baru         |
| Kunoichi      | Badan dasar ramping + pakaian ninja, dua tanto                                                  | Baru         |
| Gema          | Model petarung yang dipilih dengan shader roh tembus pandang                                    | Shader saja  |
| Pemanah roh   | Model roh + busur dan animasi memanah                                                           | Varian       |
| Pedagang      | Badan dasar + pakaian pedagang; keranjang dan gerobak dari Sand3D                               | Baru         |
| Ash Guardian  | Badan dasar diperbesar + zirah abu, retakan bara (emisi)                                        | Baru, bos    |
| Daimyo        | Badan dasar + zirah samurai lengkap, kabuto                                                     | Baru, bos    |
| Lembah        | Bahan 1A diperluas; torii, lentera, batu, maple, pinus, tanaman dari program Sand3D yang diubah | Sebagian ada |
| Benteng Kabut | Tembok, gerbang, menara, dan obor dari program Sand3D, mengikuti letak di `world.ts`            | Baru         |

Aturan aset:

- Tiap model diputar di halaman uji dan Anda lihat sebelum dipasang.
- Asal dan lisensi tiap aset dicatat di folder `licenses/` yang sudah ada.
  Aset dari dataset Sandflow ditulis "oleh Sandflow, CC BY 4.0"; aset dari
  `sand3d-objaverse` juga mencantumkan pembuat asli tiap objek.
- Program Sand3D disimpan di `tools/assets/` beserta perintah build-nya,
  supaya tiap GLB bisa dibuat ulang.
- File mentah Quaternius dan Mixamo disimpan di luar git; yang masuk repo
  hanya GLB hasil olahan.
- Layanan AI pembuat model berbayar kredit (Tripo, Meshy, Higgsfield) tidak
  dipakai. Model AI lokal lewat WanGP boleh dicoba sebagai draf (lihat bagian
  Skill).

## Dua mode tampilan

Yang diganti hanya penggambarnya, jadi progres, musuh, dan waktu tetap
berjalan sama di kedua mode.

| ID   | Kebutuhan                                                                   | Prioritas | Lulus bila                                                                    |
| ---- | --------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------- |
| M-1  | Pilihan mode (3D atau ASCII) di Pengaturan, dari beranda maupun Jeda        | P0        | Berlaku tanpa muat ulang halaman                                              |
| M-2  | Tombol T untuk berpindah                                                    | P1        | Di tengah tarung, HP dan posisi musuh tetap sama; pergantian di bawah 1 detik |
| M-3  | Mode tersimpan sebagai preferensi `viewMode`, bawaannya ASCII               | P0        | Tetap setelah halaman dibuka ulang                                            |
| M-4  | Format simpanan tidak berubah                                               | P0        | Simpanan v0.24.0 terbuka di kedua mode                                        |
| M-5  | Tanpa WebGL 2, game memakai Glyph lama dengan alasan tertulis               | P0        | Game tetap bisa dimainkan                                                     |
| M-6  | Saat grafis terputus, pemain bisa pindah ke Glyph lama                      | P1        | Dialog "Grafis terputus" punya pilihan itu                                    |
| M-7  | Mode Lihat (V) jalan di semua mode                                          | P1        | Zoom dan geser bekerja                                                        |
| M-8  | Latar beranda ikut mode: render 3D atau render ASCII                        | P2        | Latar berganti saat mode diganti                                              |
| M-9  | Aset 3D diunduh sekali dan dipakai kedua mode, dengan layar muat            | P0        | Berganti mode tidak mengunduh ulang                                           |
| M-10 | File HTML offline memakai Glyph lama; 3D dan ASCII di versi yang di-hosting | P0        | Di HTML offline, kedua opsi nonaktif dengan alasan tertulis                   |

P0 wajib untuk rilis, P1 diusahakan ikut, P2 boleh menyusul. M-10 ada karena
file HTML offline tidak bisa memuat file GLB dari disk.

## UI semua layar

Semua layar dirombak dengan satu sistem desain untuk kedua mode, memakai
render 3D dari 1A+ sebagai gambar utama. Yang berubah adalah HTML, CSS, dan
teks menu di `src/main.ts`, tanpa framework baru.

| Kelompok           | Layar                                                                                                    |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| Masuk              | Beranda, Lihat lembah, Pilih Petarung, konfirmasi "Mulai lagi?"                                          |
| Saat main          | HUD, minimap, bar bos, petunjuk tombol, kontrol sentuh, toast, bar Mode Lihat, layar muat 3D             |
| Menu               | Jeda, Latihan Gema, Pengaturan (termasuk pilihan mode), Cara Bermain, Tas Ronin dan boon, Peta, Prasasti |
| Akhir dan gangguan | Benteng Kabut Runtuh, Ronin Gugur, "Ulang checkpoint?", "Ke menu utama?", "Grafis terputus"              |

| Referensi Anda                                                     | Yang diambil                                                      | Diterapkan di                   |
| ------------------------------------------------------------------ | ----------------------------------------------------------------- | ------------------------------- |
| Portal game terang dan [GamePill](https://gamepill.com/portfolio/) | Banner utama dengan satu tombol besar, kartu berderet, tab filter | Beranda, Pilih Petarung         |
| Situs "Demon Awaken"                                               | Judul besar dan tebal, blok warna tegas                           | Beranda, Jeda, menang dan gugur |
| Lembar siluet senja                                                | Siluet gelap di depan langit berwarna                             | Latar beranda dan layar muat    |
| Pertarungan bos 3D                                                 | HP kiri atas, bar bos bawah tengah                                | HUD pertarungan                 |
| HUD shooter di ponsel                                              | Joystick kiri, tombol bulat kanan, minimap kanan atas             | HUD sentuh                      |

Aturan sistem desain:

- Warna, ukuran huruf, jarak, dan sudut dari variabel CSS di satu tempat.
- Judul Cinzel, angka dan label IBM Plex Mono (dipakai hemat).
- Beranda: render 3D selebar layar, judul besar, satu tombol utama.
- Kartu petarung: potret besar dari model 3D, bukan ikon glyph.
- Panel bertekstur dan berlapis (kertas, tinta, bingkai), bukan kotak gelap
  rata.
- HUD: HP kiri atas, bar bos bawah tengah, aksi kanan bawah, minimap kanan
  atas, sama di kedua mode.
- Teks isi minimal 14 px di desktop dan 12 px di ponsel; kontrol sentuh
  minimal 44 px.
- Kontras teks minimal 4,5:1, fokus keyboard terlihat, "kurangi gerak"
  dihormati.
- Bahasa tetap Indonesia; Cara Bermain mencantumkan tombol T.

| Palet usulan | Warna   | Dipakai untuk                     |
| ------------ | ------- | --------------------------------- |
| Dasar        | #0E0C0D | Latar layar dan panel             |
| Teks         | #F2EDE6 | Teks utama (kontras 16,7:1)       |
| Merah torii  | #C02B2B | Bar HP dan ikon, bukan teks kecil |
| Aksi         | #E8762C | Tombol utama dan fokus            |
| Emas lentera | #E0B567 | Souls, kemajuan                   |

Lulus bila tangkapan layar di empat ukuran bersih, termasuk tombol Gema yang
kini menutupi "WASD" di 1280×720.

## Mode 3D

Mode 3D menampilkan dunia dan pertarungan yang sama lewat kamera perspektif.
Semua yang terbaca di Glyph harus terbaca juga di 3D.

| ID   | Kebutuhan                                                                                                | Prioritas | Lulus bila                                                            |
| ---- | -------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------- |
| D-1  | Kamera perspektif mengikuti petarung, dekat seperti 1A+, utara tetap di atas                             | P0        | WASD bergerak searah layar; Ronin minimal seperlima tinggi layar      |
| D-2  | Tanah bertekstur dari `height()`: jalan, sungai kecil, kolam, rumput, pohon, torii, lentera              | P0        | Letak benda dan tabrakan sama dengan Glyph                            |
| D-3  | Benteng Kabut dari set modular Blender, mengikuti `world.ts` dan `fortress.ts`                           | P0        | Gerbang, tembok, dan jalur sama dengan Glyph                          |
| D-4  | Semua peran (petarung, Gema, roh, pemanah roh, pedagang, Ash Guardian, Daimyo) sebagai model berkerangka | P0        | Tiap peran dikenali dari siluetnya                                    |
| D-5  | Senjata: katana, tongkat, dua tanto, busur roh                                                           | P0        | Panjang senjata sesuai jangkauan di simulasi                          |
| D-6  | Animasi diam, jalan, lari, serang, Gema, kena, roboh untuk tiap peran                                    | P0        | Rekaman menunjukkan semuanya tanpa meluncur                           |
| D-7  | Waktu ayunan animasi mengikuti jendela serang simulasi                                                   | P0        | Kena terjadi saat senjata terlihat mengenai; angka keseimbangan tetap |
| D-8  | Tanda tanah dari `marks.ts` (6 jenis, termasuk peringatan serangan)                                      | P0        | Bentuk dan waktunya sama dengan Glyph                                 |
| D-9  | Efek tebasan, kena, empat elemen, panah, guncangan kamera                                                | P0        | Daftar paritas dengan Glyph terpenuhi                                 |
| D-10 | Suasana per area: cahaya tepi, kabut berlapis, lentera, bara                                             | P0        | Anda setujui lewat screenshot tiap area                               |
| D-11 | Bloom, vignette, koreksi warna; mati di kualitas rendah                                                  | P1        | Target kecepatan tetap tercapai                                       |
| D-12 | Bar HP, tanda "!", dan angka kerusakan menempel di atas tokoh                                            | P0        | Posisi benar di kamera perspektif                                     |
| D-13 | Kamera membingkai bos saat Ash Guardian atau Daimyo aktif                                                | P1        | Bos dan petarung selalu terlihat                                      |
| D-14 | Ragdoll tambahan setelah animasi roboh                                                                   | P2        | Tubuh jatuh wajar, tidak tembus tanah                                 |

## Mode ASCII

Mode ASCII mengikuti gaya akun Instagram [ztryfu](https://www.instagram.com/ztryfu/) ("ASCII visuals. A Korean
vampire game. Solo dev."): adegan 3D sungguhan yang setiap permukaannya
tersusun dari huruf. Analisis ini dari grid profil pada 16 Desember;
postingan dan videonya terkunci di balik login, jadi gerakannya belum
terlihat.

| Ciri                       | Yang terlihat di ztryfu                                                                                | Artinya untuk Forsaken World                                                                   |
| -------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Dasar 3D                   | Kamera perspektif; tokoh dan lantai punya volume, bayangan, dan kedalaman                              | Memakai adegan dan model yang sama dengan Mode 3D                                              |
| Huruf di permukaan         | Baris huruf di tiap batu lantai mengikuti miringnya batu; huruf dekat lebih besar dari yang jauh       | Huruf ditempel di ruang dunia, bukan grid layar datar                                          |
| Kerapatan mengikuti terang | Bagian terang padat, bagian gelap jarang; celah antar batu hitam                                       | Huruf dipilih dari terang hasil cahaya                                                         |
| Warna                      | Huruf putih-abu di latar nyaris hitam; warna hanya untuk makna: api biru roh, halo emas, kelopak merah | Dasar monokrom, warna aksen untuk roh, elemen, dan bahaya                                      |
| Rumput                     | Goresan panjang yang miring searah bilah; biru di malam hari, hijau-kuning di adegan lain              | Rumput instanced bertekstur goresan                                                            |
| Benda bercahaya            | Api, percikan, dan cincin halo tetap halus dan bersinar                                                | Benda emisif tidak diubah jadi huruf, diberi bloom                                             |
| Partikel                   | Kelopak merah dan percikan biru berbentuk huruf                                                        | Partikel memakai sprite huruf                                                                  |
| Latar                      | Dinding kolom huruf yang menjauh ke kedalaman                                                          | Latar jauh berupa bidang teks berkabut                                                         |
| Tokoh                      | Topi lebar dan jubah panjang Korea, siluet sangat terbaca                                              | Ronin bercaping dari 1A sudah cocok; tekniknya yang diambil, bukan desain tokoh atau adegannya |

Keputusan usulan: Mode ASCII dan Mode 3D memakai satu adegan 3D yang sama.
Yang berbeda hanya set material dan post-processing, jadi berganti mode tidak
memuat ulang dunia. Renderer Glyph lama tetap ada sebagai cadangan untuk
perangkat tanpa WebGL 2 dan untuk file HTML offline.

| ID   | Kebutuhan                                                                                                                       | Prioritas | Lulus bila                                                              |
| ---- | ------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| A-1  | Material glyph: huruf dari atlas dipilih sesuai terang hasil cahaya, dipetakan triplanar di ruang dunia dengan ukuran sel tetap | P0        | Baris huruf mengikuti permukaan dan tidak berkedip saat kamera bergerak |
| A-2  | Warna huruf dari warna dasar permukaan yang diredam; latar nyaris hitam                                                         | P0        | Screenshot dominan monokrom, warna hanya pada aksen                     |
| A-3  | Benda emisif (roh, lentera, halo, tebasan, elemen) tidak dijadikan huruf, diberi bloom                                          | P0        | Bentuknya halus dan terang di atas huruf                                |
| A-4  | Rumput dan daun berupa kartu goresan huruf yang bergoyang tertiup angin                                                         | P0        | Arah goresan mengikuti bilah                                            |
| A-5  | Tepi siluet tokoh dipertegas (garis tepi atau kontras)                                                                          | P0        | Tokoh terbaca di atas lantai huruf, juga dalam screenshot hitam-putih   |
| A-6  | Tanda tanah, bar HP, angka, dan UI tetap jelas, tidak dijadikan huruf                                                           | P0        | Peringatan serangan terbaca sama dengan Mode 3D                         |
| A-7  | Partikel (kelopak, bara, darah, percikan) sebagai sprite huruf                                                                  | P1        | Terlihat di rekaman tarung                                              |
| A-8  | Latar jauh berupa bidang kolom huruf berkabut                                                                                   | P1        | Kedalaman tiga lapis terbaca                                            |
| A-9  | Ukuran sel huruf ikut pengaturan kualitas; lebih besar di ponsel                                                                | P1        | Target fps tetap tercapai                                               |
| A-10 | Aksen kana atau kanji pada benda suci (torii, prasasti)                                                                         | P2        | Anda setujui lewat screenshot                                           |

Atlas huruf dibuat dari IBM Plex Mono yang sudah ada di proyek.
`AsciiEffect` bawaan three.js tidak dipakai: ia menggambar teks DOM di grid
layar setiap frame, lambat dan tidak menghasilkan huruf yang menempel di
permukaan.

## Arsitektur teknis

Kedua mode hidup di folder baru `src/view3d/` sebagai satu adegan 3D dengan
dua set material. Simulasi dan data dunia tidak disentuh; yang dibagi bersama
hanya keadaan gerak tiap tokoh. Glyph lama (`scene.ts`) tetap sebagai
cadangan.

```mermaid
flowchart TB
  subgraph semua["Dipakai semua mode"]
    rules["Aturan main (tetap)<br/>game.ts, langkah 60 Hz"]
    data["Data dunia (tetap)<br/>world.ts, fortress.ts"]
    motion["Keadaan gerak (dipindah)<br/>dari scene.ts ke modul bersama"]
  end
  semua --> main["main.ts (diubah)<br/>memilih mode: viewMode"]
  main --> ui["UI HTML dan CSS (baru)<br/>satu sistem desain, semua mode"]
  main --> glyph["Glyph lama (cadangan)<br/>tanpa WebGL 2, HTML offline"]
  main --> shared["Adegan 3D bersama<br/>src/view3d/: GLB, animasi"]
  assets["Aset 3D (terpisah)<br/>GLB, tekstur, atlas huruf"] --> shared
  shared --> v3d["Tampilan 3D<br/>material PBR, bloom"]
  shared --> vascii["Tampilan ASCII (baru)<br/>material huruf di permukaan"]
```

Satu adegan 3D, dua tampilan: arsitektur dua mode, simulasi bersama, dua
penggambar.

`main.ts` memilih adegan 3D atau Glyph lama. Di adegan 3D, berganti antara 3D
dan ASCII hanya menukar material dan pengaturan post-processing; model,
animasi, dan cahaya tetap.

Perubahan pada kode lama:

- `src/main.ts` memilih penggambar dari preferensi. Antarmukanya mengikuti
  yang sudah dipanggil: render, resize, quality, sharpen, addTrauma, mark.
- Penerjemah keadaan game ke pose (Motion) pindah dari `scene.ts` ke modul
  bersama, tanpa mengubah tampilan Glyph.
- Tiap mode punya canvas sendiri, supaya konteks grafisnya tidak bentrok.
- Zoom dan geser Mode Lihat pindah ke masing-masing penggambar.
- `src/fx.ts` memakai skala per titik, supaya bar HP dan angka benar di
  kamera perspektif.
- `view3d` ditambahkan di `src/preferences.ts`; preferensi lama tetap
  terbaca.

Dependensi: tidak ada dependensi runtime baru. Dari three 0.180 dipakai
GLTFLoader, SkeletonUtils, AnimationMixer, dan EffectComposer. Model dikompres
(meshopt, tekstur WebP) dengan alat gratis saat build.

## Performa, aksesibilitas, dan pengujian

Kecepatan harus diukur di perangkat sungguhan, karena 105 tes yang ada
menguji aturan main, bukan gambar. Anggaran di bawah adalah usulan.

| Anggaran Mode 3D    | Batas                                                         |
| ------------------- | ------------------------------------------------------------- |
| Kecepatan           | ≥ 60 fps di GPU terintegrasi, ≥ 30 fps di ponsel menengah     |
| Draw call per frame | ≤ 150                                                         |
| Segitiga per frame  | ≤ 300 ribu                                                    |
| Lampu berbayangan   | 1 (bulan), peta bayangan 1024 px                              |
| Ukuran tekstur      | ≤ 1024 px; 2048 px hanya untuk petarung dan bos               |
| Resolusi            | Rasio piksel ≤ 2, turun otomatis sampai 60% seperti sekarang  |
| Aset 3D             | ≤ 20 MB, dimuat per area (lembah dulu, benteng saat mendekat) |

Kualitas rendah mematikan bloom, bayangan, dan rumput rapat.

Cara uji di tiap tahap:

- `npm run check`, `npm test`, `npm run build`, dan `python3 -I release.py`
  lulus.
- Tes baru untuk preferensi `view3d`, peta keadaan gerak ke klip animasi, dan
  `project()` di 3D.
- Uji asap di browser tanpa layar: mulai permainan di kedua mode tanpa error
  halaman.
- Screenshot kedua mode di 1280×720, 1366×768, 1920×1080, dan 390×844.
- Rekaman gerak di laptop Anda (ThinkPad, RTX A1000) dan satu ponsel.
- Main sampai tamat di kedua mode sebelum rilis.

Aksesibilitas: elemen dibedakan lewat nama atau ikon, bukan warna saja.
"Kurangi gerak" mematikan guncangan kamera dan partikel berat.

## Skill gratis tanpa kredit

Semua skill di sini gratis berlisensi MIT dan tidak memerlukan kunci API atau
kredit. Tiap skill wajib meninggalkan bukti; tanpa bukti, skill itu dianggap
tidak dipakai.

### Paket game three.js (wajib)

Dari [majidmanzarpour/threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills)
(3.804 bintang, commit terakhir 10 Desember 2026).

| Skill                          | Dipakai saat                                 | Bukti                                                  |
| ------------------------------ | -------------------------------------------- | ------------------------------------------------------ |
| `threejs-game-director`        | Awal tiap sesi                               | Rencana fase dan `artifacts/game-progress.md`          |
| `threejs-aaa-graphics-builder` | Sebelum dan sesudah tiap perubahan visual    | Skor 10 kategori dengan screenshot                     |
| `threejs-aaa-vfx-builder`      | Tebasan, elemen, panah, efek bos             | Rekaman: ancang-ancang, kena, sisa efek                |
| `threejs-game-ui-designer`     | Mockup dan kode UI                           | Screenshot di 1280×720 dan 390×844                     |
| `threejs-gameplay-systems`     | Kamera dan rasa pukulan (hitstop, guncangan) | Rekaman; simulasi tidak ditulis ulang                  |
| `threejs-qa-release`           | Sebelum mengajukan hasil                     | Angka dari `inspect-threejs-canvas.mjs` dan daftar cek |
| `threejs-debug-profiler`       | Layar kosong, tampilan rusak, fps turun      | Angka draw call dan segitiga                           |

Tiga skill lain di paket yang sama (`threejs-3d-generator`,
`threejs-image-generator`, `threejs-audio-generator`) memakai layanan berbayar
kredit, jadi tidak dipasang. Direktur sendiri menyatakan pekerjaan tanpa
layanan luar tidak perlu memeriksa kunci.

### Rujukan API three.js (wajib)

Dari [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills)
(5.285 bintang). Isinya dokumen saja, dipasang 12 karena Anda meminta seluruh
asset skill three.js.

| Skill                  | Dipakai untuk                            |
| ---------------------- | ---------------------------------------- |
| threejs-fundamentals   | Adegan, kamera, loop gambar              |
| threejs-loaders        | Memuat GLB                               |
| threejs-asset-pipeline | Memperkecil model dan tekstur            |
| threejs-materials      | Bahan PBR atau toon                      |
| threejs-lighting       | Bulan, cahaya tepi, lentera, bayangan    |
| threejs-textures       | Tanah, rumput, daun, partikel            |
| threejs-animation      | AnimationMixer dan perpindahan klip      |
| threejs-postprocessing | Bloom, vignette, koreksi warna           |
| threejs-geometry       | Tanah dan rumput instanced               |
| threejs-interaction    | Kamera dan Mode Lihat                    |
| threejs-shaders        | Tanda serangan, efek elemen, shader Gema |
| threejs-performance    | Draw call, instancing, pengukuran        |

### Blender (untuk membuat model baru)

Dari [roble3/cc-blender-skill](https://github.com/roble3/cc-blender-skill)
(sekitar 7.200 pemasangan untuk `blender-modeling`). Skill ini menjalankan
Blender di komputer Anda lewat [Blender Lab MCP](https://www.blender.org/lab/mcp-server/)
resmi (perlu Blender 5.1 ke atas), jadi gratis. Alat Hyper3D dan Hunyuan di
MCP versi lain bisa meminta kredit; jangan dipakai.

| Skill                                      | Dipakai untuk                                  |
| ------------------------------------------ | ---------------------------------------------- |
| text-to-blender                            | Pintu masuk dan pengaturan MCP                 |
| blender-modeling                           | Caping, zirah, kabuto, senjata, tembok benteng |
| blender-materials dan blender-uv-texturing | Bahan dan tekstur                              |
| blender-animation                          | Animasi tambahan yang tidak ada di pustaka     |
| blender-export                             | Ekspor GLB untuk three.js                      |
| animation-quality-gate                     | Cek animasi sebelum dipakai                    |

### ASCII (rujukan, opsional)

Mode ASCII dibangun dengan `threejs-shaders`, `threejs-textures`, dan
`threejs-postprocessing` di atas. Sebagai rujukan tambahan ada
`ascii-animation` dari [iart-ai/web-animation-skills](https://github.com/iart-ai/web-animation-skills) (MIT, sekitar 6.100
pemasangan). Pakai hanya bagian urutan kerapatan huruf dan rasio sel; resep
`AsciiEffect`-nya tidak sesuai target karena berbasis grid layar.

### Sand3D (alat, bukan skill)

Sand3D tidak dipasang lewat `npx skills`. Agen memasangnya di folder
`tools/assets/` dengan `uv add sand3d` (atau `pip install sand3d`, Python
3.13), lalu membaca [docs/api.md](https://github.com/Sandflow-ai/sand3d/blob/main/docs/api.md) dan [llms.txt](https://github.com/Sandflow-ai/sand3d/blob/main/llms.txt) sebelum menulis program. Anda
tidak perlu bisa Python; agen yang menulis dan menjalankannya.

### AI lokal gratis (opsional, di laptop Anda)

Sebelas repo dari [daftar video AI gratis](https://x.com/heybhumi_/status/2133034354582659127) ini jalan di GPU sendiri tanpa
kredit. Hasilnya video, gambar, suara, atau model kasar, bukan aset siap
pakai; semua tetap harus lulus gerbang visual. Kode semuanya gratis, tetapi
bobot (weights) tiap model punya lisensi sendiri yang dicek sebelum hasilnya
masuk game.

Yang diusulkan dipakai:

| Alat                                                 | Dipakai untuk di Forsaken World                                                                                                         | Lisensi kode                                            | Catatan                                                                                                    |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [WanGP](https://github.com/deepbeepmeep/WanGP)       | Satu aplikasi untuk semua di bawah: video trailer, gambar konsep tokoh, model 3D kasar (Hunyuan3D 2.1, TRELLIS.2), musik dan efek suara | WanGP Community License 2.0: gratis, hasil boleh dijual | Klaim jalan mulai 4 GB VRAM untuk model tertentu; punya antarmuka MCP sehingga Claude Code bisa memakainya |
| [FramePack](https://github.com/lllyasviel/FramePack) | Menghidupkan screenshot 1A jadi klip trailer atau latar beranda                                                                         | Apache-2.0                                              | Minimal 6 GB memori GPU; unduhan model lebih dari 30 GB                                                    |
| [Wan2.1](https://github.com/Wan-Video/Wan2.1)        | Model video yang dipakai WanGP                                                                                                          | Apache-2.0                                              | Versi 1.3B butuh sekitar 8,2 GB VRAM tanpa kuantisasi                                                      |

Rujukan saja (sudah tercakup WanGP, berat, atau kurang cocok):

| Repo                                                                             | Lisensi kode                                     | Alasan tidak diutamakan                         |
| -------------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------- |
| [HunyuanVideo](https://github.com/Tencent-Hunyuan/HunyuanVideo)                  | Tencent Hunyuan Community License                | Bisa lewat WanGP; lisensi punya batasan wilayah |
| [LTX-Video](https://github.com/Lightricks/LTX-Video)                             | Apache-2.0 (bobot OpenRail-M)                    | Bisa lewat WanGP                                |
| [Open-Sora](https://github.com/hpcaitech/Open-Sora)                              | Apache-2.0                                       | Berat untuk laptop                              |
| [CogVideo](https://github.com/zai-org/CogVideo)                                  | Apache-2.0 (bobot 2B Apache, 5B lisensi sendiri) | Ada pilihan yang lebih ringan                   |
| [AnimateDiff](https://github.com/guoyww/AnimateDiff)                             | Apache-2.0                                       | Commit terakhir Juli 2024                       |
| [Open-Sora-Plan](https://github.com/PKU-YuanGroup/Open-Sora-Plan)                | MIT                                              | Berat untuk laptop                              |
| [Stability generative-models](https://github.com/Stability-AI/generative-models) | MIT (bobot lisensi Stability)                    | Ada pilihan yang lebih baru                     |
| [ComfyUI-WanVideoWrapper](https://github.com/kijai/ComfyUI-WanVideoWrapper)      | Apache-2.0                                       | Butuh ComfyUI; WanGP lebih sederhana            |

Aturan pemakaian:

- Gambar konsep dari AI hanya acuan untuk dimodelkan di Blender atau Sand3D;
  tidak dipasang langsung.
- Model 3D dari Hunyuan3D atau TRELLIS diperlakukan sebagai draf: dirapikan,
  diberi rig di Mixamo, diuji di render putar.
- Video dipakai untuk trailer dan latar beranda (M-8), bukan untuk isi game.
- Belum saya uji di laptop Anda. Kartu RTX A1000 versi laptop memorinya
  kecil, jadi kecepatannya belum pasti; cek dulu memori GPU-nya di Task
  Manager.

### Sudah ada di akun Claude Anda

`ponytail`, `superpowers` (writing-plans, test-driven-development,
systematic-debugging, verification-before-completion), `frontend-design`, dan
`design:accessibility-review`.

### Perintah pasang

Jalankan di folder akar repo. Ketiganya sudah dicoba di folder kosong pada 16
Desember dan memasang 12, 7, dan 7 skill.

```bash
npx skills add cloudai-x/threejs-skills -a claude-code -s threejs-fundamentals threejs-geometry threejs-materials threejs-lighting threejs-textures threejs-animation threejs-interaction threejs-shaders threejs-postprocessing threejs-performance threejs-loaders threejs-asset-pipeline -y

npx skills add majidmanzarpour/threejs-game-skills -a claude-code -s threejs-game-director threejs-aaa-graphics-builder threejs-aaa-vfx-builder threejs-game-ui-designer threejs-gameplay-systems threejs-qa-release threejs-debug-profiler -y

npx skills add roble3/cc-blender-skill -a claude-code -s text-to-blender blender-modeling blender-materials blender-uv-texturing blender-animation blender-export animation-quality-gate -y
```

Skill pihak ketiga dijalankan dengan izin penuh agen. Baca SKILL.md-nya
sebelum dipakai.

## Tahapan dan kriteria selesai

Ada sepuluh tahap, masing-masing berhenti di gerbang persetujuan Anda. Branch
kerja dibuat dari `claude/chapter-i-polish` (atau branch 1A, setelah
di-push).

1. **Tahap 0. Rapikan repo.**
   - Isi: push kode 1A ke GitHub; perbarui Forsaken-World.html dari v0.5.3 ke
     v0.24.0; perbaiki tombol Gema yang menutupi "WASD" di 1280×720;
     keluarkan video 19,8 MB; satukan folder `Milestones/` dan `milestones/`.
   - Gerbang: tes lulus. Menghapus file dan menggabungkan ke `main` menunggu
     persetujuan Anda.
2. **Tahap 1A+. Perbaiki sudut pamer.**
   - Isi: tujuh perbaikan di bagian Hasil Tahap 1A.
   - Gerbang: lulus standar visual dan Anda setujui.
3. **Tahap 1B. Sudut pamer ASCII.**
   - Isi: A-1 sampai A-6 di adegan Gerbang Roh yang sama, dengan tombol
     pengganti mode sementara.
   - Gerbang: screenshot 3D dan ASCII berdampingan dari sudut kamera yang
     sama, plus rekaman tebasan; Anda setujui.
4. **Tahap 1C. Mockup UI versi 2.**
   - Isi: Beranda, Pilih Petarung, HUD, Jeda, dan tampilan ponsel, memakai
     render dari 1A+ dan 1B.
   - Gerbang: Anda setujui mockupnya.
5. **Tahap 2. UI baru di game.**
   - Isi: semua layar di bagian UI, dikerjakan di Glyph lama dulu.
   - Gerbang: screenshot empat ukuran bersih; game tetap main normal.
6. **Tahap 3. Pengalih mode dan kerangka 3D.**
   - Isi: pisahkan penghitung pose dari `scene.ts`; M-1 sampai M-10; pemuat
     aset dan layar muat.
   - Gerbang: berpindah 3D, ASCII, dan Glyph lama di tengah tarung tanpa beda
     HP atau posisi.
7. **Tahap 4. Lembah penuh.**
   - Isi: D-1, D-2, D-8, D-10, A-7, A-8 untuk lembah; benda dan tanaman dari
     program Sand3D.
   - Gerbang: bisa berjalan dari awal sampai Ash Guardian di kedua mode;
     screenshot Anda setujui.
8. **Tahap 5. Tokoh dan tarung.**
   - Isi: model Biksu, Kunoichi, pemanah roh, pedagang, Ash Guardian; D-4
     sampai D-7, D-9, D-12.
   - Gerbang: lembah bisa ditamatkan di kedua mode dengan ketiga petarung.
9. **Tahap 6. Benteng Kabut dan Daimyo.**
   - Isi: D-3 (bangunan dari program Sand3D), model Daimyo, D-13, suasana
     benteng di kedua mode.
   - Gerbang: game bisa ditamatkan di kedua mode.
10. **Tahap 7. Polesan dan rilis.**
    - Isi: D-11, D-14, A-9, A-10, M-6, M-8, anggaran performa, uji ponsel,
      trailer (opsional lewat WanGP atau FramePack), rilis.
    - Gerbang: semua ukuran berhasil tercapai.

Bila sebuah gerbang visual dua kali ditolak, pilihannya: ganti aset dengan
model buatan Blender, atau tunda area itu di 3D dan biarkan Glyph.

## Risiko dan pertanyaan

Risiko terbesar: tokoh baru (terutama dua bos) tidak setara mutunya dengan
Ronin di 1A. Penahannya adalah render putar dan gerbang visual sebelum model
dipasang.

| Risiko                                                    | Penanganan                                                             |
| --------------------------------------------------------- | ---------------------------------------------------------------------- |
| Tokoh baru tidak serasi gayanya dengan Ronin 1A           | Semua dari badan dasar dan bahan yang sama; diuji berdampingan         |
| Pakaian Quaternius bergaya Eropa                          | Caping, jubah, dan zirah Jepang dibuat di Blender                      |
| Blender MCP belum terpasang di komputer Anda              | Tahap 1A+ sampai 4 bisa berjalan tanpa Blender; pasang sebelum Tahap 5 |
| Aset memberatkan unduhan dan ponsel                       | Kompresi, muat per area, anggaran performa                             |
| Lisensi Mixamo                                            | File mentah di luar git; hanya GLB olahan yang di-commit               |
| Tiap fitur harus dikerjakan untuk dua mode                | Aturan tetap di simulasi; daftar paritas per fitur                     |
| `main.ts` (1.224 baris) rusak saat UI dan pengalih diubah | Perubahan kecil per commit; uji asap tiap tahap                        |
| Skill menyuruh agen terus bekerja melewati gerbang        | Prompt menegaskan berhenti di tiap gerbang                             |
| Skill pihak ketiga memuat instruksi yang tidak diinginkan | Baca SKILL.md dulu; tidak ada kunci API yang diberikan                 |

Pertanyaan untuk Anda. Bila tidak dijawab, jawaban bawaan yang dipakai.

1. Mode ASCII menggantikan tampilan Glyph sekarang, dan Glyph lama tinggal
   sebagai cadangan? Bawaan: ya.
2. Mode bawaan saat pertama main, ASCII atau 3D? Bawaan: ASCII.
3. 1A perlu diperbaiki dulu (1A+), atau dianggap lulus dan perbaikannya masuk
   Tahap 4? Bawaan: perbaiki dulu.
4. Apa lanjutan prompt asal setelah "sebelum aku"? Bawaan: tidak ada tambahan.
5. Anda bersedia memasang Blender 5.1 dan Blender Lab MCP di laptop? Bawaan:
   ya, sebelum Tahap 5.
6. Referensi situs game untuk menu dalam game saja, atau juga halaman
   promosi? Bawaan: dalam game saja.

## Prompt lanjutan

Unduh dokumen ini sebagai Markdown, simpan sebagai `docs/PRD.md` di repo
(ganti PRD lama), lalu tempel prompt ini di Claude Code. Lampirkan juga
screenshot 1A dan gambar referensi Anda.

```text
/ponytail
Baca docs/PRD.md (versi 3). Kerjakan Tahap 0 dan Tahap 1A+ saja.

Aturan tetap:
- Tanpa layanan berbayar kredit. Jangan pasang atau jalankan threejs-3d-generator,
  threejs-image-generator, threejs-audio-generator, dan jangan jalankan probe kunci API.
- Dilarang membuat tokoh atau pohon dari Cylinder/Sphere/Box/ConeGeometry.
- Benda dan tanaman baru boleh dari Sand3D (tools/assets/, baca docs/api.md dulu).
  Buang rumput bawaan programnya, catat kredit Sandflow di licenses/.
- Jangan ubah aturan main, angka keseimbangan, atau format simpanan. Tanpa React.
- npm run check, npm test, dan npm run build harus lulus.
- Tanya saya sebelum menghapus file atau menggabungkan ke main.

Langkah:
1. Pasang skill dengan tiga perintah di bagian "Skill gratis tanpa kredit" bila belum ada.
   Jalankan threejs-game-director, lalu threejs-aaa-graphics-builder.
2. Tahap 0: push kode 1A ke branch baru, lalu kerjakan isi Tahap 0. Tunjukkan rencana hapus dan merge dulu.
3. Tahap 1A+: perbaiki tujuh masalah di tabel "Hasil Tahap 1A", satu per satu.
4. Nilai sendiri dengan visual-scorecard.md dan tabel gagal otomatis.
   Perbaiki semua yang gagal atau kategori di bawah 2 sebelum menunjukkan ke saya.
5. Tunjukkan: screenshot 1280x720 ukuran penuh (kamera main dan bidikan lebar),
   render putar Ronin baru, rekaman gerak, skor per kategori, dan kelemahan yang masih ada.
6. Berhenti dan tunggu persetujuan saya, walau skill menyuruh lanjut.
```

Setelah 1A+ disetujui, prompt berikutnya cukup: "Lanjut Tahap 1B sesuai
docs/PRD.md, berhenti di gerbangnya." Begitu seterusnya untuk tiap tahap.
