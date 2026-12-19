# Forsaken World · Ronin Valley

Game aksi dark fantasy Jepang untuk satu pemain, berjalan di browser. Seorang
petarung membebaskan lima roh di lembah terkutuk dan menumbangkan Ash Guardian.
Runtuhnya Guardian membuka jembatan utara ke Benteng Kabut, tempat Daimyo
Terkutuk menunggu. Seluruh dunia digambar dari glyph teks, dan lukisan beranda
dicat sendiri oleh kode — tidak ada aset gambar yang wajib ada.

Game bisa dimainkan dari awal sampai tamat: lembah, lalu benteng.

## Hujan Bara · Duel di Gerbang Roh

Hujan Bara adalah tantangan satu arena terpisah dari kampanye Glyph. Ronin
menghadapi tiga Yūrei. Cakaran pertama memberi waktu 0,75 detik untuk bereaksi.
Roh kedua membuka dengan sapuan berjangkauan lebih jauh. Roh terakhir
menyelingi sapuan dengan cakar cepat. Berlindung di belakang pilar bisa memutus
serangan. Musuh akan mengitari penghalang untuk mengejar Ronin.

Jalankan `npm ci`, `npm run build` dan `node showcase-offline.mjs --storm`.
Buka `dist/Forsaken-World-Hujan-Bara-Interaktif.html` di browser dengan WebGL 2. Semua
model, tekstur, font, lisensi dan suara tersedia offline. Efek suara dibuat
dengan Web Audio sesudah tombol mulai ditekan. Perangkat sentuh memakai
kualitas ringan secara otomatis. Tambahkan `?q=low` di desktop atau `?q=high`
di ponsel untuk memilih kualitas secara manual.

### ASCII di Hujan Bara

Untuk langsung membuka menu dalam mode ASCII, jalankan
`node showcase-offline.mjs --storm --ascii` sesudah build. Buka
`dist/Forsaken-World-Hujan-Bara-ASCII.html`. Mulai duel, tekan **P** untuk
menemukan air terjun di Telaga Gema, lalu seret kamera untuk melihat
pantulan dan bebatuan dari sudut lain. **T** mengganti tampilan tanpa
mengulang duel. **P** mengembalikanmu ke arena.

Pakaian Ronin, lawan latihan, dan Yūrei memakai koordinat awal model.
Saat sendi bergerak, tiap segitiga membawa pola kainnya. Untuk gerbang,
pepohonan, dan batu, shader memproyeksikan glyph pada bidang yang mengikuti
normal permukaan. Dua ukuran kisi dibaurkan ketika jarak berubah. Air,
percikan, kabut, dan rumput memakai atlas IBM Plex Mono yang sama.

Mode kualitas tinggi memakai bayangan bulan dinamis, oklusi ambien dari
buffer kedalaman, dan delapan sampel kabut sepanjang setiap sinar kamera.
Mode ringan menggunakan empat sampel, mengurangi partikel, serta menonaktifkan
bayangan dinamis dan bloom. Perangkat sentuh memakai mode ringan secara bawaan.

Untuk merekam frame pengujian, jalankan
`python scripts/smoke-ascii.py --chromium /path/to/chromium --captures /tmp/forsaken`
dengan Playwright Python. Skrip memutus akses jaringan, mengganti mode,
mengecek posisi dan waktu simulasi, serta menyimpan gambar arena, telaga,
dan sanggar pada kamera yang dapat diulang.

| Kontrol | Aksi |
| --- | --- |
| WASD atau panah, Shift | Bergerak, berlari |
| J atau klik kiri | Menebas |
| K | Jurus pilihan dari sanggar. Jurus awal adalah nomor 15 |
| Q atau klik kanan | Tahan untuk bertahan. Mulai dalam 0,22 detik sebelum kontak untuk menangkis dan membalas dengan kekuatan ganda dalam 1,5 detik |
| Spasi | Berguling |
| E | Saat Gema penuh, serang dua kali dari jarak maksimal lima meter tanpa penghalang |
| B | Tahan untuk membuka roda aura. Arahkan kursor atau gunakan panah. Lepas B untuk memilih atau tekan Esc untuk membatalkan |
| 1, 2, 3, 4, 0 | Pilih Api, Petir, Es, Cahaya atau Roh |
| T, M, P | Ganti 3D dan ASCII, buka sanggar, kunjungi telaga |
| Esc, R, V, H | Jeda duel, mulai ulang, ubah kamera, sembunyikan panel |

Di menu awal, arahkan kursor ke ikon aura untuk melihat efeknya pada Ronin.
Klik atau ketuk untuk menetapkan pilihan. Aura mengubah tampilan dan efek
pedang. Besar serangan tetap sama. Saat roda aura terbuka, waktu duel berhenti.
Di Sanggar Roh, pilih waktu di baris **Momen kontak** untuk melihat pose saat
serangan mengenai lawan, lalu tekan **Putar** untuk melanjutkan gerakan.

Di layar sentuh, geser sisi kiri untuk bergerak. Ketuk sisi kanan untuk
menebas. Gunakan tombol Tahan, Hindar dan Jurus untuk aksi lainnya.

Gerakan bela diri memakai 30 rangkaian pose. Pinggul dan bahu mendahului
pergelangan, sedangkan kaki yang menapak menggunakan IK dua ruas. Waktu kontak
dipertahankan dari sketsa dan daftar gerakan. Animasi ini dibuat secara
prosedural. Rekaman video tidak dipakai sebagai motion capture.

### Navigasi dan pemeriksaan

Sudut poligon Recast sudah disimpan di `src/view3d/arenaNav.ts`. Untuk membuat
ulang sesudah mengubah `src/view3d/arena.ts`, gunakan g++ dan jalankan
`bash scripts/bake-navigation.sh /path/to/recastnavigation` dari root proyek.
Versi sumber Recast yang dipakai adalah `9f4ce64458dfae86e1239c525ddc219c4e9e06f1`.
Saat bermain, pencarian jalur menggunakan Dijkstra dan uji garis pandang
terhadap bentuk penghalang. Browser tidak perlu memuat pustaka native.

Jalankan `npm run check`, `npm test` dan sesudah membuat HTML offline,
`python scripts/smoke-storm.py --chromium /path/to/chromium` dengan Playwright
Python. Uji ini memainkan tiga gelombang, berpindah mode, memakai Gema, lalu
memeriksa kondisi kemenangan dan mulai ulang. Jalankan juga
`python scripts/smoke-storm-ui.py --chromium /path/to/chromium` untuk
menguji pilihan aura, pembatalan, jeda, dan penempatan tombol pada delapan
ukuran layar dengan input desktop dan sentuh.

## Telaga Gema dan Gerbang Roh

![Lintasan roh di telaga dalam mode 3D dan ASCII](artifacts/lepas-roh.webp)

Pilih **Putar demo** atau tekan **C** untuk melihat dua Gema, empat
elemen dan pelepasan roh biru dalam satu putaran 14 detik. Tekan **T**
kapan pun untuk membandingkan gerakan yang sama di 3D dan ASCII.
Tekan **C** lagi untuk berhenti. [Lihat perbandingan dua Gema](artifacts/telaga-gema.webp).

Jalankan `npm install`, `npm run build`, lalu `node showcase-offline.mjs --preview`.
Buka `dist/Forsaken-World-Dua-Mode.html` di peramban dengan WebGL 2. Berkas
ini sudah memuat model, tekstur, font dan lisensi. Tampilannya dimulai di
Telaga Gema dalam mode ASCII dengan elemen Api. Lewat server lokal, buka
`/showcase3d.html?place=pond&mode=ascii&element=api`. Tambahkan `&q=low`
untuk mengurangi beban gambar.

| Tombol | Tindakan |
| --- | --- |
| T | Beralih antara 3D dan ASCII pada kamera yang sama |
| P | Berpindah antara telaga dan duel. Simulasi duel berhenti sementara di telaga |
| C | Memulai atau menghentikan demo telaga. Tambahkan `&tour` pada URL telaga untuk memutarnya sejak awal |
| J di telaga | Melepas roh biru dari tangan menuju gerbang |
| E | Memanggil dua Gema merah yang memudar. Di telaga kamera ikut mendekat |
| 1 / 2 / 3 / 4 | Memilih Api, Petir, Es atau Cahaya |
| 0 | Mengembalikan aura Roh di telaga dan menonaktifkan elemen pedang di arena |
| H | Menyembunyikan atau menampilkan antarmuka |
| WASD / Shift / J | Bergerak, berlari atau menebas di Gerbang Roh |
| V | Mengubah sudut kamera di Gerbang Roh |

Seret di telaga untuk memutar kamera. Gunakan roda tetikus untuk memperbesar
atau memperkecil. Di layar sentuh, gunakan tombol pada layar. Saat duel,
geser di sisi kiri untuk bergerak dan ketuk sisi kanan untuk menebas.

Telaga adalah tempat melihat pakaian, pantulan dan efek dari dekat. Duel
berlangsung di Gerbang Roh. Gema dan elemen pada versi ini hanya memengaruhi
tampilan. Kampanye Glyph, progres dan berkas simpan tetap terpisah.

### Uji luring pratinjau

Setelah membuat berkas HTML, jalankan `python scripts/smoke-showcase.py`
dengan Python Playwright dan Chromium yang sudah tersedia. Opsi
`--chromium` memilih executable lokal. Opsi `--captures dist/captures`
menyimpan tangkapan kedua mode. Peramban uji bekerja tanpa jaringan.
Skrip ini opsional dan tidak dibutuhkan untuk memainkan demo.

## Menjalankan

Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run build        # hasil ke dist/
npx http-server dist # atau server statis apa pun
```

Buka alamat yang ditampilkan server. Membuka `dist/index.html` langsung lewat
`file://` juga jalan, hanya saja checkpoint tidak tersimpan antar sesi.

| Perintah        | Kegunaan                                             |
| --------------- | ---------------------------------------------------- |
| `npm run build` | Bundel game ke `dist/`, plus build uji `stage-1..3/` |
| `npm test`      | Tes simulasi dan visual tanpa browser                       |
| `npm run check` | Typecheck TypeScript                                 |

## Kontrol

| Tombol         | Aksi                                     |
| -------------- | ---------------------------------------- |
| `WASD` / panah | Bergerak                                 |
| `J` / `K`      | Serangan ringan / berat                  |
| `Spasi`        | Menghindar                               |
| `E`            | Makan ransum                             |
| `I`            | Buka tas                                 |
| `Q`            | Panggil dua Gema Ronin                   |
| `F`            | Istirahat di lentera, atau baca prasasti |
| `M`            | Buka peta lembah                         |
| `V`            | Mode Lihat                               |
| `Esc`          | Jeda                                     |

### Mode Lihat

Tekan `V` atau tombol kaca pembesar di bawah tombol jeda. Dunia berhenti,
tetapi angin, api, dan aura tetap bergerak. HUD menyingkir, lalu kamera
bebas digerakkan:

- Zoom 0,75× sampai 3,5× dengan roda tetikus, `+`/`-`, atau cubitan dua jari.
  Makin dekat, kamera makin rendah (45° ke 30°) dan kain ronin digambar
  paling rapat.
- Geser sampai 10 meter dari ronin dengan seret atau `WASD`.
- `R` mengembalikan posisi kamera. `V`, `Esc`, atau tombol yang sama untuk
  keluar.

Zoom dan geseran meluncur halus ke tujuannya, termasuk saat keluar. Bilah
bawah menampilkan fps.

### 60 fps

- Simulasi tetap berjalan 60 Hz, dan gambar diinterpolasi di antara langkah.
- Chunk dunia dibangun dengan jatah waktu 2,5 ms per frame. Chunk tepat di
  luar layar disiapkan lebih dulu saat ada waktu luang. Chunk yang ganti
  tingkat detail menunggu, dan detail lamanya tetap tampil sementara. Hanya
  chunk tanpa pengganti sama sekali yang dibangun seketika.
- Jika frame terus lebih lama dari 1/50 detik selama sekitar 3 detik,
  resolusi gambar turun 10%, paling rendah sampai 60%. Hentakan sesaat tidak
  dihitung. Resolusi tidak naik lagi dalam sesi yang sama, supaya tidak
  naik-turun.

Di layar sentuh, joystick ada di kiri bawah dan tombol aksi di kanan bawah.
Petunjuk di layar menyebut tombol sentuh, bukan tombol keyboard. Di ponsel:

- Tombol dan teks HUD dijaga minimal 44 px dan 12 px.
- HUD menjauh dari notch, sudut bulat, dan garis beranda lewat inset
  _safe-area_.
- Saat ponsel dipegang mendatar, menu jeda tersusun dua kolom, tombol panel
  tetap terlihat walau isinya digulir, dan Peta Lembah tampil di samping
  keterangannya.

Serangan punya buffer input 0,28 detik, jadi tekanan di akhir recovery tetap
terbaca. Recovery serangan boleh dibatalkan dengan menghindar, tapi active
frame-nya tidak.

Saat menjelajah, Ronin **berjalan** tenang (1,8 unit/detik) dengan katana
dibawa rendah di sisi kanan. Tahan `Shift` atau dorong joystick penuh untuk
berlari (5,2 unit/detik). Begitu musuh dekat, ia otomatis berlari dan memasang
kuda-kuda dua tangan. Saat tenang beberapa detik, HUD hampir hilang seperti di
video target; HUD kembali penuh begitu ada musuh atau Ronin terluka. Selama HP
belum penuh, bar tetap cukup terbaca, dan saat HP rendah bar tampil penuh.

Saat HP atau stamina berkurang, bar menyala sesaat. Bagian yang baru hilang
tertinggal sebagai jejak pucat, menunggu 0,2 detik, lalu menyusut ke nilai
baru. Pukulan berikutnya memulai ulang jeda itu, jadi kerusakan beruntun
terbaca sebagai satu potongan. Di 25 HP atau kurang, bar HP diberi cincin
merah dan tanda `!`, jadi peringatannya tidak hanya bergantung pada warna.

Serangan ringan bisa dirangkai jadi tiga tebasan: kanan atas ke kiri bawah,
kebalikannya, lalu tebasan dari atas kepala. Tekan lagi paling lambat 0,32
detik setelah tebasan sebelumnya selesai. Tebasan ketiga memberi damage 1,35×
dan menjatuhkan roh.

Hanya satu roh yang menyerang dalam satu waktu. Roh lain berputar mengelilingi
Ronin sekitar 2,5 unit sambil menunggu giliran, dan berbalik arah kalau
terhalang.

Tingkat kesulitan naik bertahap:

- **Roh pertama** di dekat titik awal (60 HP) adalah tempat belajar: satu
  tebasan berat menjatuhkannya.
- **Empat roh berikutnya** punya 90 HP. Untuk menjatuhkan mereka perlu satu
  tebasan berat dan satu ringan, atau tiga tebasan ringan beruntun.
- **Serangan balik:** roh yang terluka tapi belum jatuh membalas lebih cepat.
  Ancang-ancang cakar berikutnya hanya 0,5 detik, bukan 0,72. Waktu itu masih
  cukup untuk melihat telegraf dan menghindar. Tandanya, mata roh menyala dan
  percikan tertarik ke arahnya.
- **Ash Guardian** punya 340 HP. Saat mengamuk, ia menyusul setiap sapuan
  dengan cakar, dan jeda antar-serangannya hanya 60% dari biasanya.

Pemain yang hanya membalas pukulan tanpa menghindar akan kehabisan ransum atau
gugur di Guardian. Pemain yang membaca telegraf menang dengan HP yang masih
lega.

Setiap pukulan meninggalkan bekas glyph di dunia, dan tiap jenis pukulan punya
bentuk sendiri:

| Pukulan              | Bekas                                              |
| -------------------- | -------------------------------------------------- |
| Cakar roh            | Tiga garis cakaran di tanah                        |
| Sapuan Guardian      | Bulan sabit serpihan yang terlempar, lalu jadi abu |
| Gelombang Guardian   | Retakan yang menjalar keluar                       |
| Tebasan ringan Ronin | Satu goresan                                       |
| Tebasan berat Ronin  | Goresan bersilang dengan percikan                  |

Semua bekas menyala putih sesaat, lalu mendingin dari bara ke abu. Jika
perangkat meminta gerakan dikurangi, bentuknya tetap muncul tetapi tidak ada
percikan yang terlempar.

## Petarung

Permainan Baru dimulai dengan memilih petarung. Pilihan disimpan di checkpoint.

| Petarung | Senjata      | Ciri                                                                                          |
| -------- | ------------ | --------------------------------------------------------------------------------------------- |
| Ronin    | Katana       | Angka Chapter I: seimbang, lari 5,2 unit/detik                                                |
| Biksu    | Tongkat      | Jangkauan 2,95 / 3,2, lebih lambat (4,8). Serangan berat memutar tongkat, mengenai sekeliling |
| Kunoichi | Tanto kembar | Paling cepat (5,7), tebasan ringan murah, gulingan kebal 0,15 detik, jangkauan pendek         |

Gema mengikuti petarung yang dipilih (_Gema Biksu_, _Gema Kunoichi_).

Sosok ronin mengikuti rekaman rujukan 15 Desember. Ia memakai jubah hitam
panjang yang melebar ke ujung. Badan dan lengan bajunya penuh huruf putih,
roknya bergaris putih, dan kerahnya bersilang di dada. Saat kamera mendekat,
setiap baris kain bertuliskan huruf atau garis. Saat bermain biasa hanya
separuh baris, supaya ringan. Kasanya berupa piringan anyaman gelap
dengan pinggiran emas, mahkota gelap, dan lambang putih, dan duduk tepat di
atas bahu. Tali emas melingkar di pinggang dengan simpul yang menggantung, dan
kaki terlihat di bawah ujung jubah. Kaki digambar 1,4× lebih panjang dan badan
1,06× (`LEGS` dan `TRUNK` di `src/actors.ts`), jadi ia tinggi dengan badan
pendek seperti di rujukan. Rangka, jangkauan serangan, dan ragdoll tidak
berubah. Gema ronin memakai bentuk yang sama dalam warna merah. Syal dan mata
tidak lagi digambar pada ronin karena sosok rujukan tidak memilikinya.

## Elemen

Tombol `1`–`4` mengikat elemen ke senjata selama 10 detik. Biayanya 25 stamina,
dan setelah habis senjata perlu 8 detik sebelum bisa diikat lagi. Di layar
sentuh, tombol _Elemen_ mengikat elemen yang tertera. Bila sedang aktif atau
sedang pulih, ketukan memilih elemen berikutnya.

| Elemen | Efek pada setiap pukulan petarung                                    | Aura di figur                                   |
| ------ | -------------------------------------------------------------------- | ----------------------------------------------- |
| Api    | Membakar: 3 × 6 damage tiap 0,6 detik                                | Lidah api di tepi topi, bahu, dan lengan        |
| Petir  | Melompat ke musuh lain terdekat (≤ 4,2 unit), 50%                    | Petir bercabang dari kepala dan lengan, lingkar |
| Es     | Jam musuh melambat ke 60% selama 3 detik (langkah dan ancang-ancang) | Kristal berputar, es di tepi topi, salju turun  |
| Cahaya | Memulihkan 4 HP (ringan) atau 8 HP (berat)                           | Tiang cahaya naik di sekitar kepala, kilau emas |

Cahaya yang dibawa petarung ikut berwarna elemen, jadi rumput di sekitarnya
tersiram jingga, hijau-kuning, biru, atau putih keemasan. Gulingan melepaskan
roh biru yang naik dari tubuh. Musuh yang terbakar atau membeku membawa sisa
api atau es kecil di tubuhnya.

Petarung, musuh, dan gema yang berdiri di tepi kolam, sungai, atau parit
benteng terpantul di air: terbalik, lebih gelap, dan beriak.

## Benteng Kabut

Setelah Ash Guardian runtuh, segel merah di jembatan utara pecah. Di seberang
air berdiri Benteng Kabut: halaman luar, tembok batu berplester putih dengan
gerbang beratap, halaman tengah, lalu halaman dalam di depan menara. Obor dan
panji merah berdiri di sepanjang jalan batu, pinus beku di lerengnya.

- **Pemanah roh** (tiga ekor) menjaga jarak 3,6–7,6 unit. Saat membidik,
  sebuah jalur tipis di tanah mengikuti posisimu. 0,32 detik sebelum panah
  lepas, jalurnya mengunci dan memerah. Melangkah keluar dari jalur, atau
  berguling menembusnya, membuat panah lewat. Tembok, pohon, dan tiang
  menahan panah. Didekati, pemanah mundur. Terpojok, ia menembak dari
  tempatnya.
- **Dua roh veteran** menjaga jalan di antara gerbang.
- **Daimyo Terkutuk** (600 HP) hanya bertarung di halamannya. Dari dekat ia
  menebas dengan nodachi (sapuan 3,05 unit). Dari jarak menengah ia
  menerjang lurus (jalur ditandai di tanah). Di bawah 2/3 HP ia menembakkan
  kipas lima panah abu ke arahmu. Di bawah 1/3 HP ia murka: jeda antar
  serangannya tinggal 62%, dan dari dekat ia bisa menyambung sapuan dengan
  terjangan.
- Dua lentera baru: di ujung jembatan dan di balik tembok dalam. Keduanya di
  luar pandangan musuh, jadi aman untuk beristirahat sebelum duel. Lentera
  benteng tidak bisa dipakai sebelum segel pecah.
- Peta dan radar menampilkan wilayah tempatmu berdiri: lembah atau benteng.

Daimyo yang tumbang mengakhiri permainan. Simpanan lama yang sudah menamatkan
Chapter I diangkat otomatis: jembatan utara langsung terbuka.

## Gema Ronin

`Q` memanggil dua gema merah (40 stamina, pulih 18 detik). Urutannya:

1. **Celah terbuka** di antara Ronin dan roh terdekat, berupa garis cahaya
   lebar. Gelombangnya menjatuhkan roh di dekatnya tanpa melukai.
2. **Gema mewujud di dalam celah**, menunggu, lalu keluar sekitar 2 detik
   setelah dipanggil. Celah menipis menjadi garis lalu menutup.
3. **Bertarung** selama masih ada roh dalam jangkauan, paling lama sampai detik
   ke-8,6. Tebasan gema menjatuhkan roh. Roh yang sedang jatuh tetap bisa
   dilukai, tapi tidak bisa dijatuhkan lagi sampai sempat berdiri sebentar.
4. **Berjaga** di depan Ronin setelah pertarungan dimenangkan. Kalau musuh baru
   datang sebelum waktunya habis, gema kembali bertarung. Kalau waktunya habis
   saat pertarungan belum selesai, gema langsung memudar.
5. **Memudar** menjadi serpihan glyph merah yang tertinggal di tanah.
6. **Close-up**: kamera mengikuti koreografi yang diukur dari video target.
   Sekitar 1 detik setelah gema berbaris, kamera menyentak masuk ×1,62 (0,3
   detik), lalu ×1,45 lagi 0,6 detik kemudian. Saat gema pecah, kamera
   menyentak ke sekitar ×3,8, mundur sedikit (×0,91), lalu maju pelan. Close-up
   hanya terjadi saat Ronin diam dan aman. Bergerak, menyerang, atau terkena
   serangan menarik kamera keluar dalam sekitar 0,2 detik. HUD meredup selama
   close-up.

Musuh yang kalah menjadi **ragdoll**: tubuhnya terlempar menjauhi pukulan
terakhir, jatuh mengikuti tanah, tertahan oleh batang pohon dan batu, lalu
diam. Mayat tetap tergeletak sekitar 28 detik sebelum hancur menjadi debu. Mayat tidak dihitung sebagai
musuh, tidak muncul di peta, dan tidak memberi hadiah lagi. Pengaturan
_Gerak kamera · Tenang_ mematikan seluruh zoom.

## Progres dan souls

- Tiap roh memberi 25 XP dan 5 souls; Ash Guardian memberi 100 XP dan 50 souls.
- Pemanah roh memberi 30 XP dan 6 souls; Daimyo Terkutuk 150 XP dan 60 souls.
- Tiap 75 XP naik satu level, dan tiap level menambah 4 damage katana.
- **Souls bisa ditempa menjadi boon permanen** di lentera yang aman, lewat tas:
  - _Asah katana_ — 8, 14, 22 souls, masing-masing +4 damage.
  - _Perbesar kantung_ — 10, 18 souls, masing-masing +1 kapasitas ransum.
- Membeli boon sekaligus menjadikan lentera itu checkpoint, dan langsung
  disimpan.

Checkpoint disimpan di IndexedDB dan divalidasi ketat: XP, souls, souls yang
sudah dibelanjakan, boon, posisi, dan status quest harus cocok satu sama lain,
sehingga simpanan yang diubah-ubah ditolak. Skema sekarang v3: petarung yang
dipilih, musuh benteng, dan lentera benteng ikut divalidasi. Simpanan v1 dan v2
otomatis diangkat ke v3, tidak dibuang.

## Figur dan animasi

Ronin, gema, roh, dan Ash Guardian memakai rangka 16 sendi (`src/skeleton.ts`):
panggul, dada, leher, kepala, bahu, siku, tangan, pinggul, lutut, dan
pergelangan kaki. Tangan dan kaki ditempatkan dengan IK dua tulang, jadi siku
dan lutut mengikuti sendiri. Ada pose untuk diam, berjalan, tiga tebasan
kombo, tebasan berat, menghindar, tersentak, mengangkat pedang saat memanggil
gema, cakar roh (ancang-ancang lalu menerjang), serta sapuan dan hantaman
Guardian. Langkah kaki dihitung dari jarak yang benar-benar ditempuh, jadi
kaki tidak meluncur. Arah hadap dan pose dihaluskan antarframe.

Gerakan tidak kaku: tiap sendi mengikuti posenya lewat pegas yang sedikit
melewati target, jadi tebasan punya gerak susulan dan berhenti dengan
mengendap. Badan condong saat berbelok. Ujung jubah atau hakama dan lengan
baju tertinggal di belakang arah gerak. Saat diam, berat badan berpindah pelan dari
satu kaki ke kaki lain. Figur mendapat cahaya tepi dari bulan, rumput
bergelombang oleh tiupan angin yang menyapu lembah, dan kabut tipis bergeser
di atas tanah.

Gerak mengalir dari inti ke ujung tubuh: panggul dan pinggul bergerak lebih
dulu, dada menyusul, lalu kepala dan tangan tiba paling akhir dengan sedikit
ayunan lebih. Pergelangan kaki paling kaku agar kaki yang menapak tidak
tergelincir. Punggung melengkung, bukan miring sebagai satu balok: punggung
bawah menekuk lebih sedikit daripada punggung atas. Kepala menoleh lebih dulu
daripada badan. Ronin melirik roh terdekat, gema melihat lawannya, roh
mengawasi ronin, dan tanpa sasaran kepala menoleh ke arah belokan. Kaki yang
terangkat berjinjit. Roh yang mengendap menggerakkan bahu dan kepalanya
mengikuti langkah, dan cakarnya membuka dan menutup. Pukulan melempar badan
menjauh dari sisi datangnya: dari kanan badan miring ke kiri, dari belakang
badan terdorong ke depan.

Saat berjalan, pinggul berputar berlawanan arah dengan bahu, dan pinggul di
atas kaki yang terayun turun sedikit. Saat berbalik di tempat, kaki ikut
melangkah memutar, jadi badan tidak lagi berputar di atas kaki yang diam.
Katana punya pegas sendiri yang lebih longgar daripada tangan: bilahnya
tertinggal saat tebasan dimulai dan sedikit melewati target di akhir. Setelah
bertarung atau berlari, napas figur lebih dalam dan cepat, lalu tenang
kembali dalam beberapa detik.

Bilah yang bergerak cepat meninggalkan guratan pucat di sepanjang busurnya
(`src/sweep.ts`). Guratan itu memudar dengan menipis dan mengecil, bukan
menggelap, karena glyph yang gelap akan terbaca sebagai lubang di depan
tubuh. Saat menghindar, ronin meninggalkan dua atau tiga bayangan tembus
pandang di sepanjang jalurnya. Lawan terakhir dalam satu pertarungan jatuh
dalam gerak lambat (0,3×, kembali normal dalam 0,75 detik). Yang diperlambat
hanya laju langkah tetap simulasi, jadi hasilnya tetap deterministik. Gerak
lambat tidak berjalan saat Gema Ronin sedang memegang kamera.

Lutut ragdoll hanya bisa menekuk ke depan. Pukulan yang mengenai sisi tubuh
ikut memutar badan saat jatuh. Ronin sendiri kini jatuh sebagai ragdoll,
terlempar menjauh dari pukulan yang menjatuhkannya. Kalau mati kelaparan, ia
roboh di tempat. Api di kepalanya padam, dan kartu "Ronin Gugur" baru muncul
setelah jatuhnya terlihat selama 1,6 detik.

Di pengaturan grafis tinggi, dunia glyph digambar ke tekstur lebih dulu
(`src/glow.ts`). Glyph paling terang (tepi putih ronin, guratan bilah, merah
gema) dipisahkan pada seperempat ukuran layar, dikaburkan dua kali, lalu
ditambahkan kembali, dan sudut layar sedikit digelapkan. Seluruh proses itu
hanya lima gambar kecil tambahan. Pengaturan grafis rendah melewatinya.

Glyph digambar melingkari tiap tulang (`src/actors.ts`): jubah ronin atau
hakama yang terbelah mengikuti kaki, kimono dengan obi, lengan baju yang
menggantung, topi, dan senjata.

Saat kamera mendekat lebih dari 1,3×, misalnya pada bidikan Gema Ronin,
kemiringannya turun dari 45° ke 30° pada pembesaran 2,5×, jadi figur lebih
terlihat dari samping. Saat bermain biasa kamera tetap 45°, begitu juga mode
2D cadangan. Ragdoll (`src/ragdoll.ts`) adalah simulasi Verlet
deterministik di atas sendi yang sama.

## Peta

Lembah dibuat mirip dengan video target. Rumput tinggi tumbuh berpetak-petak
dengan tepi lembut, berwarna hijau zaitun dengan ujung yang terkena cahaya.
Di antaranya ada rumput pendek yang gelap, ditenun dari tanda-tanda glyph
kecil, jadi tanah tidak tampak sebagai lubang hitam. Pohon punya tajuk bulat
dari tangkai daun teal yang condong keluar dan turun. Atap paviliun gelap,
dengan garis putus-putus pucat yang mengalir menuruni genteng.

Tempat-tempat di lembah:

- **Kolam** — kolam gelap berbibir batu di samping jalan pembuka. Padat dan
  tidak bisa dilewati, tetapi tidak menghalangi pandangan.
- **Paviliun** — beratap genteng, bertiang merah, dan berlentera. Padat dan
  menghalangi pandangan.
- **Sungai** — sungai dangkal yang masuk dari tepi barat dan bermuara di
  kolam. Bisa diseberangi dengan berjalan di air, dan airnya menyibak di
  sekitar Ronin.
- **Hutan Bambu** — rumpun bambu beruas di timur. Jalan timur melintas di
  tengahnya. Rumpunnya padat dan menghalangi pandangan.
- **Makam** — empat baris batu nisan di barat laut, dengan lentera batu di
  kedua sudut depan. Ronin bisa berjalan di lorong antarbaris.
- **Altar** — panggung batu bundar bercincin rune bara di persimpangan, tempat
  Ash Guardian bangkit. Panggung ini datar, jadi arena tetap lapang.

Lentera, lentera kertas paviliun, dan lentera batu makam menebar cahaya hangat
ke rumput dan tanah di sekitarnya. Ronin membawa cahaya dingin yang samar di
sekelilingnya. Glyph yang terang diangkat sedikit lebih kuat daripada yang
gelap, jadi kontras malam bertambah tanpa bayangan ikut terang. Cahaya ini
tidak mengenai figur, jadi detail glyph-nya tetap terbaca. Mode cadangan 2D
belum memakai cahaya ini.

Peta kecil di kanan atas menampilkan tanah sebenarnya: padang rumput, jalan,
air, altar, pohon, bambu, dan makam. Tekan `M`, atau ketuk peta kecil, untuk
membuka **Peta Lembah** berisi nama setiap tempat. Selama peta terbuka,
permainan berhenti. Tekan `M`, `Esc`, atau _Kembali_ untuk menutupnya.

## Roh penunggu dan prasasti

Dua dari lima roh menunggu di tempatnya sendiri. Keduanya tetap bagian dari
quest, jadi jumlah roh dan simpanan tidak berubah.

- **Roh Makam** tidur di bawah nisan. Yang terlihat hanya bara merah yang naik
  dari tanah. Saat Ronin datang sejarak 3,4, roh itu bangkit dari posisi
  terlentang dan tubuhnya terkumpul dari debu selama 1,25 detik.
- **Roh Bambu** bersembunyi di hutan bambu, dan matanya sesekali menyala di
  antara rumpun. Saat Ronin lewat sejarak 3, roh itu keluar dengan tanda `!`
  dan hamburan daun selama 0,55 detik, lalu menerjang. Serangan pertamanya
  tetap memakai ancang-ancang cakar biasa, jadi selalu ada waktu menghindar.
- Selama tidur, bersembunyi, bangkit, atau keluar dari bambu, roh penunggu
  tidak bisa dilukai atau dijatuhkan. Gema dan bidikan otomatis tidak
  mengincarnya, dan ia belum dihitung sebagai pertarungan. Setelah muncul, ia
  langsung memburu Ronin meski terhalang nisan atau rumpun. Kalau kehilangan
  jejak, ia kembali ke tempatnya, pulih, lalu tidur atau bersembunyi lagi.
- Rune di panggung Altar membara redup selama Ash Guardian hidup, dan
  menyala terang saat ia mengamuk di setengah HP.

Di sungai, paviliun, hutan bambu, makam, dan altar masing-masing ada batu
bertulis. Dari jarak 1,75 atau kurang, tekan `F` atau ketuk **Baca**:

- Tombol sentuh _Simpan_ berganti nama menjadi _Baca_ saat berada di dekat
  batu.
- Kotak bacaan muncul di bawah layar dan teksnya diketik huruf demi huruf.
  Dengan pengaturan gerak dikurangi, teks langsung tampil utuh.
- Tekan lagi untuk menampilkan seluruh baris, lagi untuk halaman berikut, lalu
  untuk menutup. `Esc` langsung menutup.
- Permainan berhenti selama membaca.
- Semua batu berada lebih dari 4,2 dari lentera, jadi `F` tidak pernah punya
  dua arti.
- Kalau ada musuh di dekat batu, bacaan ditunda.

## Dua mode tampilan (sedang dikerjakan)

Rencananya ada di `docs/PRD.md` (PRD v3): Mode 3D dan Mode ASCII di atas satu
adegan 3D dan satu simulasi yang sama, dengan Glyph (yang sekarang) sebagai
cadangan. Yang ada baru contoh untuk disetujui, belum masuk ke permainan:

- `src/tokens.css`: token desain (palet, huruf, jarak, sudut, waktu). Diuji di
  `tests/tokens.test.ts`.
- `docs/mockups/`: mockup Beranda, HUD, dan Jeda dari Tahap 1. Mockup ini
  ditolak dan menunggu Tahap 1B. Buka lewat server lokal dari akar repo,
  misalnya `python3 -m http.server`, lalu `/docs/mockups/beranda.html`.
- Tahap 1A, sudut pamer 3D: jalankan `npm run build`, lalu buka
  `dist/showcase3d.html` lewat server lokal.
  - Isinya Ronin dan satu yūrei, berupa manekin Quaternius CC0 yang diberi
    pakaian lewat kode (`src/view3d/garb.ts`), ditambah torii, lentera batu,
    dan jalan setapak di bawah bulan.
  - Kendali: WASD untuk gerak, Shift untuk lari, J, Spasi, atau klik untuk
    menebas.
  - Tekan V untuk Mode Lihat. Gunakan roda tetikus untuk memperbesar dan
    seret untuk menggeser pandangan. Tekan V lagi untuk kembali.
  - `?demo` memutar adegan berskrip. Coba `?demo&v=vista` untuk melihat
    bulan dan jalur lentera di balik torii.
  - `?still&t=3.84&v=duel` menahan satu momen. Kamera yang tersedia: `main`,
    `wide`, `hero`, `duel`, `vista`.
  - Untuk satu berkas luring, jalankan `node showcase-offline.mjs` sesudah
    `npm run build`. Buka `dist/Gerbang-Roh.html` di peramban dengan WebGL 2.
    Tambahkan `?q=low` pada alamat jika diperlukan.
  - Tahap 1B, Mode ASCII: tekan T atau tombol "3D | ASCII" di kanan atas,
    atau buka dengan `?mode=ascii`. Adegannya sama; hanya material dan pass
    akhir yang berganti (`src/view3d/ascii.ts`). Huruf menempel di
    permukaan dunia, sedangkan roh, lentera, tebasan, dan tanda cakar di
    tanah tetap halus.
  - `dist/turntable3d.html?m=ronin&p=Sword_Idle@0.5&a=90` memutar satu model.
- Prototipe Tahap 1 (`dist/prototype3d.html`) berisi badan dari kode di atas
  kerangka 16 sendi. Prototipe ini ditolak dan menunggu izin untuk dihapus.

## Struktur

| Berkas                                       | Isi                                                     |
| -------------------------------------------- | ------------------------------------------------------- |
| `src/game.ts`                                | Simulasi 60 Hz: pemain, musuh, boss, damage, save, boon |
| `src/balance.ts`                             | Seluruh angka keseimbangan, terpisah dari logika        |
| `src/marks.ts`                               | Bekas glyph dari setiap pukulan                         |
| `src/world.ts`                               | Peta lembah dan benteng, rintangan, lentera, spawn      |
| `src/fortress.ts`                            | Glyph benteng: tanah beku, tembok, gerbang, menara      |
| `src/aura.ts`                                | Aura elemen dan roh dari glyph                          |
| `src/hud.ts`                                 | Jejak bar HP/stamina dan kilatan saat berkurang         |
| `src/physics.ts`                             | Collider dan gerak karakter dengan Rapier               |
| `src/scene.ts`, `src/actors.ts`, `src/fx.ts` | Render glyph Three.js dan efek                          |
| `src/skeleton.ts`                            | Rangka sendi, pose per aksi, IK dua tulang              |
| `src/ragdoll.ts`                             | Ragdoll Verlet untuk musuh dan ronin yang jatuh         |
| `src/sweep.ts`                               | Guratan bilah yang memudar                              |
| `src/glow.ts`                                | Bloom dan vignette di grafis tinggi                     |
| `src/landscape.ts`, `src/paint.ts`           | Lukisan lembah prosedural berlapis                      |
| `src/valley.ts`                              | Bidang parallax beranda                                 |
| `src/home.ts`, `src/home-depth.ts`           | Beranda dan kamera 2.5D                                 |
| `src/main.ts`                                | UI, input, loop frame, menu                             |
| `tests/`                                     | Tes simulasi tanpa browser                              |
| `docs/QA.md`                                 | Catatan uji dan keputusan desain                        |

Beranda memakai lukisan prosedural tiga lapis (latar, figur, latar depan) yang
bergerak dengan kedalaman berbeda. Jika `src/ronin-valley.webp` disediakan,
berkas itu dipakai sebagai pengganti dan dikamerai lewat `home-depth.ts`.

## Status fitur

Sudah ada:

- Chapter I penuh: lima roh, Ash Guardian dua fase.
- Benteng Kabut: tiga pemanah roh, dua roh veteran, Daimyo Terkutuk tiga
  fase, dan akhir permainan.
- Tiga petarung yang bisa dipilih: Ronin, Biksu, Kunoichi.
- Empat elemen senjata (Api, Petir, Es, Cahaya) dengan auranya, roh biru saat
  berguling, dan pantulan figur di air.
- Enam lentera sebagai checkpoint, simpan/lanjutkan, ulang checkpoint.
- Gema Ronin dengan celah, gema yang berjaga lalu memudar, close-up, roh yang
  bisa dijatuhkan, dan mayat yang tertinggal.
- Stamina, kelaparan, ransum, XP, level, souls, boon.
- Peta kecil, penunjuk arah, HUD, tas, jeda, pengaturan grafis dan suara.
- Padang rumput berpetak dan tempat-tempat bernama di lembah (Sungai, Hutan
  Bambu, Makam, Altar), serta Peta Lembah.
- Dua roh penunggu (Makam dan Bambu) dan lima batu bertulis yang bisa dibaca.
- Latihan Gema, kontrol sentuh, jeda otomatis saat tab tidak aktif,
  pemulihan saat konteks WebGL hilang.
- Beranda yang bisa dijelajahi dengan tetikus, sentuh, dan tombol panah,
  menghormati `prefers-reduced-motion`.

Belum ada atau belum terverifikasi:

- Pengukuran WebGL2 pada perangkat grafis fisik, dan uji dengan pemain baru.
  Gate rilis penuh masih terbuka.
- Kontrol sentuh masih eksperimental. HUD sudah diaudit di empat ukuran
  layar ponsel (tegak dan mendatar) di browser, tetapi belum diuji di
  perangkat sungguhan.
- APK, parry, crafting, dan multiplayer belum dikerjakan.
- Masuk dan keluar sungai belum punya suara air.
- Petarung Biksu dan Kunoichi memakai kerangka dan animasi yang sama dengan
  Ronin; yang berbeda adalah senjata, warna, perlengkapan kepala, dan angka.
- Gema memakai warna merah yang sama untuk ketiga petarung.

## Lisensi pihak ketiga

Three.js (MIT), Rapier (Apache-2.0), Cinzel dan IBM Plex Mono (OFL) — salinan
lisensinya ada di `licenses/` dan ikut disalin ke `dist/`.

## Sanggar Roh — pustaka gerakan bela diri

Tekan **M** dari Telaga Gema atau Gerbang Roh untuk membuka sanggar.
Pilih 1 dari 30 koreografi 3D, putar dalam kecepatan normal atau separuh,
jeda, geser waktu animasi, putar sudut kamera dengan seretan dan ubah zoom
dengan roda tetikus. Tekan **T** untuk membandingkan 3D dan ASCII pada saat
yang sama. Klik **Pakai duel** pada jurus yang didukung, lalu tekan **K**
untuk menggunakannya di Gerbang Roh. Tekan **Spasi** untuk berguling
dan **J** untuk menebas. Tombol **M** mengembalikan lokasi sebelumnya.

Sanggar menggunakan animasi keyframe orisinal yang disusun untuk rig
Ronin dari 18 sketsa pose dan daftar 12 gerakan tambahan. Koreografinya
adalah pendekatan visual untuk game fantasi, bukan rekonstruksi video
atau ekstraksi motion capture. Gerakan berpasangan dalam sanggar berjalan
dengan urutan pose yang diselaraskan; belum memakai simulasi grappling
fisik atau collision antartulang. Gerakan pertunjukan yang memerlukan
tali ring diinterpretasikan sebagai gerakan roh. Kampanye Glyph tetap
menggunakan sistem pertarungannya sendiri.

Buat edisi yang langsung membuka Sanggar Roh dengan `npm run build`
lalu `node showcase-offline.mjs --martial`.
Buka `dist/Forsaken-World-Sanggar-Roh.html` secara luring.

### Sanggar Roh v2 — Pelataran dan alur duel

- Pelataran melingkar dengan batu bersegmen, lingkar kuningan, jalur samping,
  enam pilar roh berlampu, dan minimap posisi Ronin/Yūrei. Render 3D dan ASCII
  tetap membaca layout serta state yang sama.
- Animasi 30 jurus menggunakan Hermite monoton agar pose kunci tetap tepat
  dan laju di antaranya tidak selalu berhenti. Koreksi dua tulang untuk kaki
  rendah mempertahankan panjang paha/betis; bahu, leher, jari, dan blend
  masuk/keluar jurus ikut bergerak. Untuk jurus pukulan/tendangan berpasangan,
  penempatan kontak diberi koreksi kecil pada saat impact.
- WASD/Shift bergerak dengan akselerasi dan perlambatan. J tebas (15 daya),
  K jurus (24), Spasi hindar (22), Q / klik kanan tahan. Tangkisan yang tepat
  waktu menangkal penuh; guard biasa memakai daya dan sedikit nyawa.
  Musuh punya fase ancang-ancang, serangan dan pemulihan serta arah serangan
  yang terkunci. Tiga serangan sukses mengusirnya, lalu gelombang berikutnya
  lebih cepat. R atau tombol ulang memulai duel dari awal jika kalah.
- Jurus masih koreografi prosedural berbasis sketsa, bukan motion capture.
  Kontak hanya penyesuaian visual terbatas, tidak ada simulasi gulat fisik
  penuh. Fitur ini tetap terpisah dari kampanye Glyph.

Verifikasi: `npm run check`, `npm test`, `npm run build`,
`node showcase-offline.mjs --martial` dan
`python scripts/smoke-flow.py --chromium /path/to/chromium`.
