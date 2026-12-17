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

### Gema Ronin mengikuti video target · 11 Desember 2026

Acuan: rekaman `Recording_2026-12-07_171520.mp4` (34,5 detik, potret). Rekaman
dibandingkan fase demi fase dengan build ini pada 1280 × 720 (dipotong ke rasio
yang sama) dan 390 × 844.

| Fase di video | Sebelumnya | Sekarang |
| --- | --- | --- |
| Celah lebar sekitar 3 detik, gema berdiri di dalamnya | Garis 0,8 detik di atas kepala Ronin; gema turun dari udara pada 1,3 detik | Celah terbuka di antara Ronin dan roh terdekat, ditahan sampai gema keluar pada 2,1 detik, lalu menipis menjadi garis dan menutup |
| Musuh terjatuh oleh gema | Hanya stagger 0,18 detik | Gelombang celah dan tebasan gema menjatuhkan roh (jatuh, tergeletak, bangkit). Tidak bisa dijatuhkan ulang selagi jatuh, lalu ada jeda 0,9 detik setelah bangkit |
| Mayat tetap tergeletak | Larut dalam 0,7 detik | Jatuh telentang menjauhi pukulan, tergeletak 28 detik, lalu hancur 1,6 detik |
| Gema berjaga di depan Ronin | Berdiri di samping Ronin pada waktu tetap 7,35 detik | Berkumpul 2 unit di depan Ronin begitu tidak ada roh tersisa, berjaga 3,2 detik, dan kembali bertarung bila ada ancaman baru |
| Gema memudar, serpihan merah di tanah | Partikel terbang 0,8 detik | Memudar 1 detik; serpihan glyph tertinggal di tanah selama close-up |
| Close-up panjang dengan halo putih, lepas saat berjalan | Zoom 1,5 detik pada waktu tetap | Kamera mendekat bertahap, lalu menahan Ronin dari kepala sampai kaki selama 4,2 detik. Hanya terjadi saat Ronin diam dan aman, dan langsung lepas saat ia bergerak, menyerang, atau terluka |
| Satu gema membawa obor | Tidak ada | Gema kiri membawa nyala kecil dengan cahaya hangat |

Perubahan pendukung:

- Tebasan gema lebih sering dan lebih ringan (10 damage tiap 0,95 detik).
  Damage per detiknya sama dengan sebelumnya (15 tiap 1,48 detik).
- Bila waktu gema habis saat pertarungan belum selesai, mereka memudar dalam
  0,45 detik, tidak berdiri diam di samping boss.
- Close-up menjaga lebar minimal 2,3 unit agar lengan Ronin tetap terlihat di
  layar potret. Renderer cadangan 2D dibatasi zoom 2,2× agar tidak kabur.
- HUD sekunder meredup selama close-up; tombol jeda tetap utuh.

Tes bertambah dari 40 menjadi 49: celah dan gema di dalamnya, gelombang yang
menjatuhkan roh tetapi bukan Guardian, larangan menjatuhkan ulang, mayat dan
tidak ada hadiah ganda, berjaga lalu memudar, ancaman baru yang memanggil gema
kembali, close-up yang hanya terjadi saat diam, target latihan yang tertahan
selama celah, dan gema yang memudar saat waktunya habis di tengah pertarungan.

Belum sama dengan video: pavilion besar dan kolam gelap di video adalah aset
lingkungan, bukan logika. Wajah dan proporsi model glyph juga tidak diubah.

### Rangka, ragdoll, kombo, dan peta · 11 Desember 2026

| Area | Perubahan | Alasan |
| --- | --- | --- |
| Figur | Rangka 16 sendi dengan IK dua tulang menggantikan figur kaku. Pose untuk diam, berjalan, tiga tebasan kombo, tebasan berat, menghindar, tersentak, memanggil gema, cakar roh, serta sapuan dan hantaman Guardian | Sebelumnya hanya kaki dan lengan baju yang bergeser sedikit, dan semua serangan memakai satu ayunan yang sama |
| Gerak | Fase langkah dihitung dari jarak yang benar-benar ditempuh, arah hadap musuh dan gema dihaluskan, dan pose di-blend dengan konstanta sekitar 33 ms | Kaki meluncur di tanah, musuh memutar badan seketika, dan pergantian state langsung patah |
| Ragdoll | Musuh yang kalah menjadi ragdoll Verlet: terlempar oleh pukulan, panjang tulang dijaga, lutut dan siku tidak terlipat rata, bertumpu di tanah, tertahan pohon dan batu, lalu tidur | Mayat sebelumnya hanya diputar rebah seperti papan |
| Kombo | Tiga tebasan ringan berantai dalam jendela 0,32 detik. Tebasan ketiga memberi damage 1,35× dan menjatuhkan roh | Serangan ringan selalu sama, tanpa ritme |
| Musuh | Hanya satu roh yang menyerang dalam satu waktu. Yang lain berputar di sekitar Ronin sekitar 2,5 unit dan berbalik arah bila terhalang | Dua roh bisa memulai ancang-ancang di saat yang sama |
| Peta | Kolam gelap di samping jalan pembuka dan paviliun beratap genteng, sesuai video target. Keduanya padat dan tampil di peta kecil. Pohon dan batu yang menimpa keduanya dipindahkan; tiang gerbang dan lentera tidak diubah | Lingkungan di video belum ada |
| Kinerja | Satu figur sekitar 1.700 glyph dan 0,17 ms CPU. Sinus dan cosinus per glyph diganti tabel | Versi pertama rangka butuh 0,27 ms per figur |

Tes bertambah dari 49 menjadi 54: ragdoll menjaga panjang tulang, rebah di
atas tanah, tidur, terlempar menjauhi pukulan, dan deterministik; ragdoll
tidak masuk ke batang pohon; kombo tiga tebasan dan jendelanya; satu penyerang
dalam satu waktu; kolam dan paviliun padat, air tidak menghalangi pandangan,
dan paviliun menghalangi.

Diverifikasi di 1280 × 720 dan 390 × 844 tanpa error konsol: berjalan,
kombo, tebasan berat, menghindar, roh yang mencakar, ragdoll, urutan Gema
Ronin lengkap, kolam, dan paviliun.

### Mendekatkan rasa ke video target · 11 Desember 2026

Diukur dari rekaman target (30 fps, detik 13–18,5) dan rekaman game 30 fps di
1280 × 720 yang dipotong ke rasio yang sama.

| Ukuran | Target | Sebelum | Sekarang |
| --- | --- | --- | --- |
| Geser layar saat berjalan (px/frame, lebar 200) | 1,09 (jalan ke utara) | 4,63 | 1,61 (jalan menyamping, setara sekitar 1,1 ke utara) |
| Luminans rata-rata (Lab L) | 43,3 | 63,1 | sekitar 45 |
| Saturasi rata-rata | 64,3 | 108,5 | sekitar 60 |
| Frame macet | 0 | 0 | 0 |

Perubahan:

- Ronin berjalan 1,8 unit/detik saat menjelajah. Ia berlari 5,2 unit/detik
  dengan `Shift`, dorongan joystick di atas 92%, atau otomatis saat ada musuh
  dekat.
- Ritme langkah 6,4 rad/detik saat berjalan, naik sampai 12,8 saat berlari.
  Badan condong dan lengan berayun lebih kuat saat berlari.
- Saat tenang, katana dibawa rendah di sisi kanan dan tangan kiri bebas.
  Kuda-kuda dua tangan dipasang saat musuh dekat.
- Dunia di-grade ke cahaya bulan (warna 42%, cahaya 62%). Figur tidak di-grade.
- HUD meredup setelah 2,5 detik tenang dan kembali penuh saat musuh mendekat,
  saat Ronin terluka, atau saat gema dipanggil.

Tes bertambah dari 54 menjadi 56: berjalan saat menjelajah, berlari bila
diminta, dan berlari otomatis bila musuh dekat; katana dibawa rendah saat
tenang. Keduanya diuji red-green.

### Mengurangi kekakuan dan memperbaiki grafik · 11 Desember 2026

| Area | Perubahan |
| --- | --- |
| Sendi | Pose dikejar lewat pegas sedikit di bawah redaman kritis (frekuensi 19, redaman 0,62) dengan substep 8 ms, menggantikan penghalusan eksponensial. Tebasan punya gerak susulan dan berhenti dengan mengendap |
| Belok | Badan condong ke arah belokan sesuai laju putar arah hadap (maksimal 0,18) |
| Kain | Ujung hakama dan lengan baju tertinggal di belakang kecepatan; ekor syal ikut terseret |
| Diam | Berat badan berpindah antar kaki dengan siklus sekitar 10 detik, kecuali saat menyerang |
| Cahaya | Cahaya tepi dari bulan pada figur (permukaan yang menghadap bulan lebih terang) |
| Rumput | Tiupan angin bergelombang menyapu lembah, menekuk rumput, dan memberi kilau |
| Kabut | Gumpalan kabut tipis tertambat di dunia dan bergeser pelan; dimatikan di kualitas rendah |

Setelah perubahan ini: luminans rata-rata 46 (target 43), saturasi 59 (target
64), dan geser layar saat berjalan 1,60 px/frame. Biaya satu figur 0,21 ms.
Tes bertambah menjadi 57 dengan tes pergeseran berat saat diam (red-green).
Pencarian skill: `cloudai-x/threejs-skills@threejs-shaders` (36 ribu install)
ditemukan tetapi tidak dipasang tanpa izin.

### Transisi kamera dan siluet mengikuti video · 11 Desember 2026

Zoom kamera di video diukur per frame (ORB + transformasi afin) pada kedua
pemanggilan gema. Hasilnya sama di keduanya, lalu diterapkan sebagai
koreografi tetap.

| Momen setelah gema berbaris | Video | Game |
| --- | --- | --- |
| Punch-in 1 | +1,0 s, ×1,62 dalam 0,3 s | +0,93 s, ×1,62 |
| Punch-in 2 | 0,6 s kemudian, total ×2,35 | 0,6 s kemudian, ×2,35 |
| Punch-in 3 (gema pecah) | total ×3,8 dalam 0,3 s | ×3,84 |
| Mundur sedikit | ×0,91 | ×0,91 |
| Tarik keluar saat melangkah | sekitar 0,2 s | sekitar 0,17 s |

Sebelumnya zoom naik dan turun secara eksponensial (1,1/s dan 3,5/s), sehingga
terasa melayang. Vigil 2,8 detik dan pecah 0,7 detik disamakan dengan video.

Siluet dirampingkan agar mendekati figur di video: hakama, badan, lengan baju,
dan topi lebih sempit. Halo diperkecil, dibuat berongga, dan dipasang di
kepala, bukan mengambang di atas topi.

Tes bertambah menjadi 59: koreografi kamera mengikuti angka dari video, dan
tarik keluar selesai dalam sekitar seperlima detik. Keduanya diuji red-green.

### Artikulasi dan kekakuan figur · 11 Desember 2026

Pencarian skill (`npx skills find`) untuk animasi karakter, inverse kinematics,
dan animasi game tidak menemukan skill untuk animasi prosedural di Three.js.
Yang muncul ditujukan untuk Roblox, Unreal, robotika, atau animasi SVG 2D.
Tidak ada yang dipasang.

Perubahan:

- Pegas per sendi: inti tubuh lebih kaku, ujung tubuh lebih longgar, dan
  pergelangan kaki paling kaku.
- Punggung melengkung. Cincin kimono mengikuti kurva melalui dada.
- Kepala menoleh ke sasaran atau ke arah belokan, dengan batas putaran leher.
- Kaki berjinjit saat terangkat.
- Bahu dan kepala roh bergerak mengikuti langkah, dan cakarnya membuka dan
  menutup.
- Badan tersentak menjauh dari arah pukulan.

Verifikasi:

- 5.808 pose dari keempat peran, setiap aksi, arah pukulan, dan arah lirikan
  semuanya terhingga dan berada di atas tanah. Arah wajah selalu berupa vektor
  satuan.
- Biaya per figur tetap sekitar 0,16 ms untuk 1.737 glyph.
- Rekaman jarak dekat 30 fps v0.10.0 dan v0.11.0 berdampingan tidak
  menghasilkan error konsol.
- Jumlah tes bertambah menjadi 63. Empat tes baru menguji tolehan kepala tanpa
  memutar badan, punggung yang melengkung, sentakan menjauh dari pukulan, serta
  ayunan kepala dan bahu roh. Masing-masing diuji red-green dengan enam mutasi.

### Artikulasi putaran kedua · 11 Desember 2026

Perubahan:

- Pinggul berputar berlawanan arah dengan bahu saat berjalan, dan pinggul di
  atas kaki yang terayun turun sedikit.
- Kaki ikut melangkah saat figur berbalik di tempat.
- Katana punya pegas sendiri, jadi bilahnya tertinggal lalu sedikit melewati
  target.
- Napas lebih dalam dan cepat setelah bertarung atau berlari.
- Saat ronin terkena pukulan, badannya terlempar menjauh dari roh terdekat.

Verifikasi:

- Ada 66 tes. Tiga tes baru menguji putaran pinggul dan turunnya pinggul,
  napas setelah bekerja keras, serta langkah saat berbalik di tempat.
  Masing-masing diuji red-green dengan empat mutasi.
- Pemeriksaan 5.808 pose, kini dengan napas setelah bertarung, tidak
  menemukan pose rusak.
- Rekaman dekat 30 fps v0.11.0 dan v0.12.0 tidak menghasilkan error konsol.
- Artifact belum dipublikasikan ulang untuk v0.11.0 maupun v0.12.0. Langkah
  itu menunggu persetujuan pemilik.

### HUD mengikuti video target · 12 Desember 2026

Video target (diperiksa ulang, md5 sama dengan unggahan sebelumnya) tidak
menampilkan HUD sama sekali selama bermain, hanya kursor `+` kecil. Teks "What
do you think of this ability?" adalah keterangan video, bukan bagian dari game.

Pencarian skill (`npx skills find`) untuk HUD dan UI game:

| Skill | Install |
| --- | --- |
| gamedev-skills/awesome-gamedev-agent-skills@game-ui-ux | 30,3K |
| majidmanzarpour/threejs-game-skills@threejs-game-ui-designer | 5,9K |
| omer-metin/skills-for-antigravity@game-ui-design | 5,2K |

Tidak ada yang dipasang. Pola bar HP dari skill game-ui-patterns (bar bayangan
yang tertinggal dan kilatan saat terkena pukulan) diterapkan langsung di
`src/hud.ts`, tanpa DOM supaya bisa diuji.

Perubahan:

- Bar HP dan stamina punya jejak pucat yang menunggu 0,2 detik lalu
  menyusut, serta kilatan 0,12 detik saat nilainya berkurang. Pukulan kedua
  memulai ulang jeda. Penyembuhan langsung menggeser jejak tanpa kilatan.
- HP 25 atau kurang memberi cincin merah dan tanda `!` pada bar HP. Denyut
  cincinnya mati bila pengguna memilih gerak dikurangi.
- HUD saat tenang turun dari opasitas 0,32 ke 0,14, dan radar ke 0,22. Saat HP
  belum penuh, bar tetap di 0,5. Saat HP rendah, bar tampil penuh.
- Gaya bar hanya ditulis ke DOM bila nilainya berubah.

Verifikasi:

- Jumlah tes bertambah menjadi 68. Dua tes baru menguji jejak, jeda, kilatan,
  pukulan beruntun, dan penyembuhan, dengan tiga mutasi red-green.
- Uji di browser dilakukan dengan berdiri di dekat roh sampai terkena pukulan
  (HP 100 ke 84). Kilatan 0,72 terlihat di frame pertama dan hilang di frame
  berikutnya. Jejak bertahan di 100% selama sekitar 0,2 detik, lalu turun ke
  84%. Tidak ada error konsol.
- Gaya HP rendah dirender dengan gerak dikurangi: tanda `!` muncul dan tidak
  ada animasi.

### Grafik, ragdoll, dan gerakan · 13 Desember 2026

Pengguna mengunggah APK mod Shades: Shadow Fight Roguelike sebagai sampel.
APK itu tidak dibuka dan tidak ada aset atau kode yang diambil, karena berkas
tersebut salinan game Nekki yang sudah dimodifikasi. Yang dijadikan patokan
hanya tingkat mutunya: gerakan yang halus, pukulan yang terasa, ragdoll, dan
cahaya. Semuanya diwujudkan dengan gaya glyph Forsaken World sendiri.

Perubahan:

- Lutut ragdoll hanya menekuk ke depan, menurut arah hadap dada yang dihitung
  dari pinggul dan tulang belakang.
- Pukulan dari samping memutar badan yang jatuh (`B.ragdoll.twist`). Arah
  hadap diambil sebelum tubuh dibalik menghadap penyerang.
- Ronin jatuh sebagai ragdoll saat mati. Kartu kematian ditunda 1,6 detik,
  dan api di kepalanya padam.
- Guratan bilah ditambahkan untuk semua figur bersenjata.
- Bayangan tembus pandang ditinggalkan saat menghindar; dimatikan di grafis
  rendah.
- Lawan terakhir dalam pertarungan jatuh dalam gerak lambat.
- Bloom dan vignette ditambahkan di grafis tinggi.
- Kapasitas batch figur dinaikkan dari 24.000 ke 36.000 glyph untuk memberi
  ruang bagi bayangan.

Bug yang ditemukan saat merekam: versi pertama guratan dan bayangan memudar
dengan menggelapkan warna. Karena glyph tidak transparan, tubuh ronin tampak
hitam saat tebasan. Sekarang keduanya memudar dengan menipis.

Verifikasi:

- Ada 73 tes. Lima tes baru menguji lutut, putaran dari pukulan samping,
  ragdoll ronin, guratan bilah, dan gerak lambat, masing-masing dengan
  mutasi red-green.
- 5.808 pose tetap valid. Biaya per figur sekitar 0,12 ms.
- Ronin direkam di browser sampai mati karena pukulan roh. Ia jatuh
  terlentang menjauh dari roh, dan kartu "Ronin Gugur" muncul 1,62 detik
  kemudian. Tidak ada error konsol.
- Rekaman pertarungan dekat dengan grafis tinggi dan rendah, rekaman
  menghindar, dan pemeriksaan ukuran ponsel tidak menghasilkan error konsol.
- Bloom menaikkan kecerahan rata-rata layar hanya 0,8 poin L.
- Belum dilakukan: mengukur biaya bloom di GPU ponsel sungguhan.
  Pemeriksaan dijalankan dengan SwiftShader, jadi angka waktunya tidak
  mewakili ponsel.

### Peta dan grafik · 13 Desember 2026

Versi 0.15.0. Permintaan: "Map dan grafik", dengan video target sebagai
patokan tampilan.

Perubahan grafik:

- Rumput tinggi hanya tumbuh di padang berpetak (`meadow` dan `grass` di
  `src/world.ts`). Padang menutupi sekitar 43% lantai lembah di luar jalan.
  Bilahnya hijau zaitun dan lebih rata terangnya dari pangkal ke ujung.
- Di antara padang ada rumput pendek yang ditenun dari tanda glyph kecil yang
  redup. Warna dasar di sela glyph diangkat ke `#0e1015`.
- Tajuk pohon kini tersusun dari tangkai daun teal. Tiap ruas mengeluarkan dua
  daun yang membuka seperti huruf V.
- Atap paviliun gelap, dengan garis putus-putus pucat menuruni genteng.
- Fallback 2D (tanpa WebGL2) kini memakai grade yang sama dengan WebGL.

Perubahan peta:

- Empat tempat baru, semuanya berbentuk glyph:
  - Sungai dangkal yang bisa diseberangi, bermuara di kolam.
  - Hutan Bambu yang dilintasi jalan timur.
  - Makam berisi baris nisan dan dua lentera batu.
  - Panggung Altar bercincin rune bara di titik bangkitnya Ash Guardian.
- Bambu, nisan, dan lentera batu padat dan menghalangi pandangan. Sungai dan
  altar tidak.
- Pohon dan batu acak yang tertimpa tempat baru dihapus. Urutan acak lama
  tidak berubah, jadi bagian lain lembah tetap sama.
- Tidak ada benda padat baru dalam jarak 2,5 dari lentera, jadi checkpoint
  lama tetap sah.
- Peta kecil kini dilukis dari tanah sebenarnya. `M` atau ketukan pada peta
  kecil membuka Peta Lembah berisi nama tempat. Permainan berhenti selama
  peta terbuka.

Bug yang ditemukan:

- Glyph ditulis shader apa adanya. Saat glow aktif (grafis tinggi), warna
  dasar masuk ke buffer tanpa konversi dan tampil hampir hitam (`#010203`).
  Di grafis rendah, warna yang sama tampil `#090b13`. Perbaikan pertama
  membuat grafis rendah abu-abu terang, dan baru ketahuan saat kedua mode
  dibandingkan. Sekarang warna dasar diberikan sesuai jalur render, jadi
  kedua mode sama-sama `#0e1015`.
- Versi pertama daun bersilang seperti huruf X. Sekarang daun membuka seperti
  V.
- Lentera batu versi pertama menutup lorong makam. Tes lorong menangkapnya,
  dan lentera dipindah ke sudut depan.
- Fallback 2D belum memakai grade, sehingga rumput baru tampil hijau neon.

Verifikasi:

- Ada 78 tes yang lulus. Lima tes baru menguji:
  - jarak tempat baru dari penanda dan checkpoint lama;
  - sungai yang bisa diseberangi dan tidak menghalangi pandangan;
  - jalan yang menembus hutan bambu, serta bambu yang padat;
  - lorong makam yang bisa dilalui;
  - altar yang lapang dan sebaran padang.
- Mutasi red-green: batu di sungai, bambu di jalan, dan rumput di mana-mana
  masing-masing membuat tesnya gagal.
- Typecheck bersih. Prettier bersih untuk `src`, `tests`, dan `README.md`.
- Sebaran kecerahan di titik awal dibandingkan dengan tiga frame video:

  | Kecerahan | Sekarang | Video |
  | --------- | -------- | ----- |
  | 10–25     | 41%      | 32%   |
  | 25–45     | 20%      | 33%   |
  | 45–70     | 19%      | 16%   |
  | 70–110    | 17%      | 16%   |

  Sebelumnya, 31% piksel hitam pekat (di bawah 10). Sekarang kurang dari 1%.
- Di titik awal, jumlah glyph turun dari 198 ribu menjadi 152 ribu. Waktu
  membangun semua chunk di SwiftShader 177–296 ms, sebelumnya 196–269 ms.
- Diperiksa di browser tanpa error konsol:
  - Peta dibuka dan ditutup dengan `M`, ketukan, dan `Esc` di desktop serta
    ponsel tegak dan mendatar.
  - Tur di grafis tinggi dan rendah.
  - Fallback 2D.
- Ada rekaman tur jalan 29 detik melewati kolam, sungai, makam, altar, dan
  hutan bambu. Rekaman dibuat dengan renderer game tanpa musuh.
- Belum dilakukan: uji di GPU ponsel sungguhan. Menyeberangi sungai belum
  punya suara air.

### Roh penunggu dan prasasti · 13 Desember 2026

Versi 0.16.0. Permintaan: tempat baru dipakai dalam permainan lewat musuh khas
tiap tempat, dan prasasti yang bisa dibaca. Panduan yang dipakai: skill
`game-ai-patterns` untuk mesin status roh, `game-ui-patterns` untuk kotak teks
berketik, dan `threejs-qa-release` untuk daftar periksa verifikasi.

Perubahan:

- Roh ke-3 kini tidur di makam (`dormant`). Saat Ronin sejarak 3,4, ia mulai
  bangkit (`rise`) selama 1,25 detik, lalu memburu. Roh ke-2 kini bersembunyi
  di hutan bambu (`hidden`). Dari jarak 3 ia keluar (`stir`, 0,55 detik, tanda
  `!`), menerjang (`lunge`) sampai sejarak 1,35, lalu menyerang dengan
  ancang-ancang cakar biasa.
- Fase-fase itu didefinisikan sebagai `asleep` dan `veiled` di
  `src/game.ts`. Selama tertutup, roh tidak bisa dilukai, dijatuhkan,
  dibidik, atau diincar gema. Saat masih tidur, roh tidak dihitung sebagai
  pertarungan. Sekembalinya ke rumah, ia tidur atau bersembunyi lagi.
- Rumah kedua roh dipindah lewat `haunts` di `src/world.ts`. Daftar `spawns`
  tidak diubah, sehingga sebaran pohon tetap sama. Jumlah roh, XP, dan
  validasi simpanan juga tidak berubah.
- Rune Altar membara redup selama Ash Guardian hidup, dan menyala terang saat
  ia mengamuk.
- Ada lima batu bertulis (`stele`), padat, dengan teks lore asli.
  - `F`, atau tombol sentuh _Baca_, membuka kotak bacaan. Teksnya diketik 40
    huruf per detik, bisa dilewati, dan bisa lebih dari satu halaman.
  - Permainan berhenti selama membaca. Dengan pengaturan gerak dikurangi, teks
    langsung tampil utuh.
  - Teks lengkap juga ditaruh di elemen khusus pembaca layar.

Bug yang ditemukan:

- Pada versi pertama, roh makam yang sudah bangkit diam jika ada nisan di
  antara dirinya dan Ronin. Bot QA04 berdiri di depannya selamanya. Sekarang
  roh yang muncul langsung memburu posisi Ronin.
- Di ponsel, ketukan yang membuka batu juga melewati baris pertama. Sekarang
  ketukan dalam 250 ms pertama diabaikan.
- Batu bertulis pertama kali tergambar sebagai tiang gerbang merah, karena
  jenis `stele` jatuh ke cabang terakhir penggambar objek.
- Perekaman memakai jam palsu Playwright. Tanpa `pauseAt`, waktu tetap
  mengalir, sehingga rekaman pertama tampak seperti Ronin mati dalam tiga
  detik. Ini kesalahan alat ukur, bukan game. Pemeriksaan ulang dengan jam
  yang dihentikan menunjukkan satu cakar mengenai di detik ke-4,7, sama dengan
  simulasi.

Verifikasi:

- Ada 82 tes yang lulus. Empat tes baru menguji:
  - roh makam yang tidur, bangkit, dan tidur lagi;
  - roh bambu yang memberi peringatan, lalu tidak memukul sebelum waktu stir
    ditambah ancang-ancang cakar;
  - roh penunggu yang tidak tersentuh gelombang celah, gema, maupun latihan;
  - kelima prasasti, termasuk jaraknya dari lentera.
- Mutasi red-green menangkap empat kerusakan yang disengaja:
  - roh tertutup bisa dilukai;
  - roh tidur dihitung sebagai pertarungan;
  - tidak ada fase peringatan;
  - penjaga di `topple` dihapus.

  Pengecekan ganda di `surge` ternyata tidak teruji sendiri, jadi dihapus.
- Bot chapter di simulasi (aturan QA04) menang pada tiga jeda reaksi (17, 300,
  dan 500 ms). Waktunya 26,8–29,4 detik, HP terendah 46, `rise` dan `ambush`
  masing-masing terjadi sekali, dan tidak ada jendela macet. Karena bot yang
  lambat bertahan sama baiknya, tekanan pertarungan Chapter I masih ringan.
  Keseimbangan tidak diubah di putaran ini.
- Diperiksa di browser tanpa error konsol, dengan simpanan yang ditanam di
  lentera:
  - membaca Prasasti Altar di desktop dengan `F` dan di ponsel dengan _Baca_;
  - roh makam bangkit dan roh bambu menyergap, direkam 15 fps dengan jam yang
    dihentikan;
  - Guardian tenang dan mengamuk di altar, dirender dengan renderer game.
- Harness regresi visual tidak dibuat di putaran ini. Game belum punya hook
  `setState`/`seed` untuk inspector, dan hook itu tidak ditambahkan ke build
  yang dikirim. Bukti pikselnya berupa tangkapan layar dan sebaran kecerahan.
- Belum dilakukan: uji di GPU ponsel sungguhan dan uji dengan pemain baru.
  Suara bangkit dan sergapan memakai derau sintetis yang sudah ada dan belum
  didengarkan.

### HUD ponsel dan trailer · 13 Desember 2026

Versi 0.17.0. Permintaan: pemeriksaan HUD dan kontrol sentuh di ponsel
(dipandu skill `ui-ux-pro-max`, `threejs-game-ui-designer`, dan
`threejs-qa-release`), serta trailer pendek (dipandu skill `video-making`).

Skill `threejs-3d-generator` dimuat, tetapi tidak bisa dipakai karena
`TRIPO_API_KEY` tidak tersedia di sesi ini. Kunci `GEMINI_API_KEY` dan
`ELEVENLABS_API_KEY` juga tidak ada, jadi tidak ada aset gambar, model, atau
suara yang dibangkitkan. Pencarian `find-skills` untuk UI game seluler dan
trailer game hanya menemukan skill dengan sedikit pemasangan. Tidak ada skill
yang dipasang.

Audit diukur dengan skrip Playwright. Dalam setiap keadaan (main, peta, tas,
jeda, membaca), skrip mengukur:

- ukuran setiap target sentuh dan jaraknya ke target lain;
- teks di bawah 12 px;
- kontras teks terhadap latar terdekat;
- bagian yang keluar layar;
- HUD yang menutupi Ronin.

Ukuran yang diuji: 390×844, 360×740, 844×390, dan 667×375.

Temuan sebelum perbaikan:

- Teks HUD ponsel 11 px (level, souls, angka bar, XP, tas), dan label tombol
  _Makan_ serta _Simpan_ juga 11 px.
- Tombol menu hanya berjarak 5 px.
- Saat mendatar, tombol _Kembali_ dan _Menu utama_ berada di luar layar, dan
  Peta Lembah hanya 218 px.
- HUD permainan belum memakai inset _safe-area_, padahal viewport memakai
  `viewport-fit=cover`.
- Tombol Gema masih tampak di atas kotak bacaan saat mendatar.
- Petunjuk di ponsel menyebut `F`, `E`, `J`, dan `K`.
- Penunjuk arah terpotong sehingga `· 12 m` tersisa sendirian di baris kedua.

Perbaikan:

- Teks HUD ponsel 12 px. Tombol _Makan_ 50 px dan _Simpan_ 52 px, dengan teks
  12 px. Jarak antartombol menu 8 px.
- Inset _safe-area_ ditambahkan sebagai margin pada HUD, peta kecil, tombol
  jeda, joystick, tombol aksi, tombol Gema, dan petunjuk.
- Pada layar mendatar setinggi 500 px atau kurang:
  - panel lebih lebar, dan menunya tersusun dua kolom;
  - deret tombol tetap terlihat saat isi panel digulir;
  - Peta Lembah tampil di samping keterangannya (326 px pada 844×390).
- Tombol Gema disembunyikan saat membaca. Kedipan "Lanjut" kini turun hanya
  sampai opasitas 0,6.
- Petunjuk menyebut tombol sentuh di layar sentuh. Arah dan jarak tidak lagi
  dipisah oleh pergantian baris.

Verifikasi:

- Audit ulang di keempat ukuran tidak menemukan masalah.
- Uji _safe-area_: semua variabel inset diberi nilai 30 px. Keenam elemen tepi
  bergeser 30 px menjauhi tepinya masing-masing.
- Yang juga diperiksa: peta di desktop, ponsel tegak, dan ponsel mendatar;
  membaca di desktop dan ponsel; fallback 2D; beranda dan jeda di desktop.
  Tidak ada error konsol.
- 82 tes lulus. Typecheck dan Prettier bersih.

Trailer berdurasi 28,2 detik, 1280×720, 30 fps. Gambarnya diambil dari game
sendiri:

- jalan-jalan di lembah, dirender tanpa HUD;
- sergapan bambu, roh makam bangkit, membaca Prasasti Altar, serta Ash
  Guardian dan Gema Ronin, direkam dari game dengan simpanan yang ditanam dan
  jam yang dihentikan.

Kartu judul dan keterangan memakai font Cinzel dan IBM Plex Mono milik game.
Suaranya disintesis dengan ffmpeg: dengung rendah, angin, gong di awal,
gong saat boss, dan gong di penutup. Trailer tidak disimpan di repo.

Belum dilakukan: uji di ponsel sungguhan, termasuk notch nyata dan GPU
seluler. Suara trailer juga belum didengarkan.

### Tekanan pertarungan, bekas pukulan, dan cahaya lentera · 14 Desember 2026

Versi 0.18.0. Permintaan: "improve the game" dengan semua skill `threejs-*`.

Skill yang dimuat:

- `threejs-game-director`, `threejs-gameplay-systems`,
  `threejs-aaa-vfx-builder`, `threejs-aaa-graphics-builder`, dan
  `threejs-debug-profiler`.
- `threejs-qa-release` dan `threejs-game-ui-designer` sudah dimuat di putaran
  sebelumnya.
- `threejs-3d-generator`, `threejs-image-generator`, dan
  `threejs-audio-generator` tidak bisa dipakai. Hasil
  `probe_asset_credentials.sh`: `TRIPO_API_KEY`, `GEMINI_API_KEY`, dan
  `ELEVENLABS_API_KEY` semuanya MISSING. Karena itu tidak ada aset yang
  dibangkitkan.
- Kit VFX dan komposer HDR dari skill VFX tidak disalin. Game ini memakai
  renderer glyph sendiri, jadi prinsipnya diterapkan langsung di renderer itu.

**Gameplay.** Ada dua bot Chapter I (fungsi `chapter` di
`tests/game.test.ts`). Keduanya mengambil keputusan setiap 100, 300, atau
500 ms. Bot naif hanya membalas pukulan dan makan, sedangkan bot terampil juga
menghindari telegraf.

Sebelum perubahan, bot naif selalu menang hanya dengan 3–5 pukulan diterima.
Satu tebasan berat (60) menjatuhkan roh 60 HP. Akibatnya menghindar tidak
pernah diperlukan.

Perubahan:

- Roh 1–4 kini 90 HP, sedangkan roh pertama tetap 60 HP.
- Roh yang terluka membalas dengan ancang-ancang 0,5 detik.
- Ash Guardian kini 340 HP. Saat mengamuk, polanya sweep → claw → pulse
  dengan jeda istirahat ×0,6.
- Boneka latihan tetap 60 HP.

Hasil sesudahnya:

| Bot           | 100 ms                      | 300 ms                      | 500 ms                      |
| ------------- | --------------------------- | --------------------------- | --------------------------- |
| Naif          | menang, HP min 32, ransum 0 | menang, HP min 33, ransum 0 | gugur di Guardian           |
| Terampil      | menang, HP min 100          | menang, HP min 46, ransum 2 | menang, HP min 53, ransum 2 |

Tes "Fights press a player who never dodges" mengunci hasil ini. Tes itu gagal
jika keseimbangan lama dikembalikan, begitu juga dengan mutasi "tanpa serangan
balik" dan "roh lunak".

**VFX.** Modul baru `src/marks.ts` membuat bekas glyph dari setiap pukulan.
Tiap jenis pukulan punya bentuk sendiri:

- cakar: tiga garis cakaran;
- sapuan: bulan sabit serpihan;
- gelombang: retakan yang menjalar;
- tebasan ringan: satu goresan;
- tebasan berat: goresan bersilang dengan percikan;
- tanda serangan balik: mata menyala dan percikan tersedot ke arahnya.

Ritme setiap bekas mengikuti tiga ketukan: kilat putih kurang dari 0,05 detik,
bentuk menyebar, lalu dingin dari bara ke abu dalam 0,3–1,6 detik.

- Pool berisi 24 bekas. Tidak ada `Math.random`, dan tidak ada alokasi saat
  bertarung.
- Dengan gerakan dikurangi, percikan tidak dilempar.
- Rekaman 30 fps pertarungan dengan Guardian dan roh bambu memperlihatkan
  kilat, retakan yang mendingin, cakaran di tanah, dan tanda serangan balik
  sebelum telegraf yang lebih pendek.

**Cahaya.** Delapan cahaya tetap ditambahkan di shader glyph lembah: empat
lentera, dua lentera kertas paviliun, dan dua lentera batu.

- Cahaya hangat dengan falloff kuadrat sampai 4,4 unit. Nyala lentera sendiri
  tidak ikut diterangi.
- Ronin membawa cahaya dingin samar sampai 2,6 unit.
- Glyph terang diangkat lebih kuat daripada glyph gelap
  (`c += max(c - .32, 0) * .45`).
- Cahaya tidak mengenai figur (uniform `lit`). Pada uji pertama, cahaya Ronin
  membuat jubahnya putih polos tanpa detail glyph.

Metrik piksel di titik awal (desktop 1280×800, render tanpa HUD):

| Metrik          | Sebelum | Sesudah |
| --------------- | ------- | ------- |
| Kontras p95–p5  | 75      | 105     |
| Entropi warna   | 4,13    | 4,56    |

Di dalam game dengan HUD, kontrasnya naik dari 77–85 menjadi 98 di desktop dan
122 di ponsel.

**Profil.** Diukur di SwiftShader pada 1280×800, grafis tinggi:

- 35–41 draw call per frame;
- sekitar 300 ribu segitiga (148–154 ribu glyph);
- CPU `render()` sekitar 2 ms, sama dengan versi sebelumnya;
- membangun semua chunk 180–280 ms, dalam rentang derau versi sebelumnya;
- `game.js` bertambah 5 KB (2.822.659 → 2.827.617 byte).

Grafis rendah memakai 37 draw call dengan sekitar 152 ribu segitiga. Biaya
loop delapan cahaya tidak terukur di SwiftShader. GPU ponsel sungguhan belum
diuji.

**Scorecard visual** (skala 0–3, sebelum → sesudah):

| Kategori               | Skor      |
| ---------------------- | --------- |
| Arah seni              | 2,5 → 2,5 |
| Ronin                  | 2 → 2     |
| Musuh                  | 2 → 2,5   |
| Interaktif             | 2 → 2     |
| Dunia                  | 2,5 → 2,5 |
| Material               | 2 → 2     |
| Cahaya                 | 1,5 → 2   |
| VFX                    | 1,5 → 2   |
| UI                     | 2 → 2     |
| Bukti performa         | 1,5 → 2   |

- Musuh naik karena kini ada tanda serangan balik dan bekas yang berbeda untuk
  tiap serangan.
- Rata-ratanya 2,15. Kini tidak ada kategori di bawah 2, tetapi ambang
  premium (2,3) belum tercapai.
- Langkah berikutnya untuk VFX: kontak lembut dengan kedalaman dan partikel 2D
  yang deterministik.
- Langkah berikutnya untuk performa: uji di perangkat sungguhan.

Verifikasi:

- 88 tes lulus, termasuk enam tes baru.
- Typecheck dan Prettier bersih.
- Diperiksa di browser tanpa error konsol:
  - membaca prasasti di desktop dan ponsel;
  - peta di tiga ukuran;
  - fallback 2D;
  - audit HUD ponsel di empat ukuran, tanpa temuan.

Belum dilakukan: uji di perangkat sungguhan, dan uji dengan pemain manusia
untuk merasakan tingkat kesulitan baru.

### Benteng Kabut, pemanah roh, Daimyo, dan pilihan petarung · 15 Desember 2026

Versi 0.19.0. Permintaan: "tambahkan variasi karakter, musuh, final boss, dan
latar tempat". Jawaban pilihan: area baru dengan final boss, petarung yang
bisa dipilih, dan pemanah roh (jarak jauh). Skill yang dipakai:
`find-skills`, `threejs-gameplay-systems` (rujukan desain encounter yang
sudah dimuat), dan `threejs-qa-release` untuk pengecekan akhir.

`find-skills` menemukan `gamedev-skills/awesome-gamedev-agent-skills@level-design`
(26,6K) dan `mengto/skills@design-game-encounters` (2,5K) untuk desain area,
lalu `mengto/skills@create-game-vfx` (2,7K) untuk VFX. Tidak ada yang dipasang
tanpa izin.

**Area.** Jembatan papan di atas air (z −18 sampai −24,6), lalu Benteng
Kabut (|x| ≤ 14,5, z −24,5 sampai −55,5): halaman luar, tembok luar dengan
gerbang beratap, halaman tengah, tembok dalam, dan halaman Daimyo di depan
menara tiga tingkat. Tanah beku, jalan batu, lantai batu berpetak, obor, panji
merah, dan pinus. Fisika memakai `walkable()` (lembah ∪ jembatan ∪ benteng)
menggantikan batas ±18, dengan geser per sumbu di tepinya. Segel merah
menahan siapa pun di z = −18 sampai Ash Guardian runtuh.

Pohon lembah yang berdiri di atas air dihapus dari parit. Shader tetap
memakai delapan cahaya, tetapi kini delapan api terdekat dari kamera dipilih
tiap frame dari 18 api (6 lentera, 2 lentera paviliun, 2 lentera batu,
8 obor).

**Musuh.** Tiga pemanah roh (50 HP) menjaga jarak 3,6–7,6 unit, membidik
0,9 detik, dan bidikannya mengunci 0,32 detik sebelum lepas. Jalur bidikan
tampil di tanah: pucat saat masih mengikuti, merah saat terkunci. Panah
terbang 13 unit/detik sejauh 11 unit, berhenti di objek apa pun, dan panah
yang menembus gulingan tidak bisa melukai lagi. Pemanah yang didekati
mundur. Bila terpojok, ia menembak dari tempatnya. Dua roh veteran (90 HP)
menjaga jalan.

**Daimyo Terkutuk.** 600 HP, nodachi 1,45× panjang katana. Pola:

- dari dekat (≤ 2,7): sapuan nodachi, ancang-ancang 0,9 detik, 30 damage;
- jarak menengah (≤ 6,5): terjangan lurus sejauh 6 unit, jalur ditandai,
  30 damage, jeda 2,4 detik;
- di bawah 2/3 HP: kipas lima panah abu sampai 10 unit, jeda 3 detik;
- di bawah 1/3 HP: murka, jeda istirahat ×0,62, sapuan bergantian dengan
  terjangan.

Ia hanya mulai bertarung bila pemain masuk halamannya, dan bila tersesat di
luar ia kembali. Lentera dalam diletakkan di balik tembok agar tidak terlihat
olehnya. Lentera pertama di ujung jembatan, di luar jarak pandang semua musuh.

**Petarung.** Ronin memakai angka lama. Biksu: tongkat, jangkauan
2,95/3,2, serangan berat memutar 360°, lari 4,8. Kunoichi: tanto kembar,
ringan 11 stamina, gulingan kebal 0,15 detik, lari 5,7. Masing-masing punya
warna, penutup kepala, dan senjata sendiri di figur glyph. Pemanah membawa
busur yang talinya ditarik sesuai bidikan. Daimyo memakai kabuto bersabit
emas dan pelindung bahu.

**Simpanan.** Skema v3: `player.id` harus salah satu dari tiga petarung
(`Object.hasOwn`, jadi `"constructor"` ditolak). Musuh benteng dan lentera
4–5 hanya sah setelah Guardian runtuh. XP dan souls dihitung per jenis
musuh. Status quest: `spirits` → `boss` → `fortress` → `complete`. Simpanan
v2 yang sudah tamat diangkat menjadi `fortress`, sehingga pemain lama
langsung bisa menyeberang.

**Tes.** 99 tes lulus (`npm test`), `npx tsc --noEmit` bersih, Prettier
bersih. Tes yang diubah karena perilaku berubah: QA04 kini berhenti saat
Guardian runtuh dan memeriksa segel terbuka serta keenam musuh benteng
muncul; "Victory presentation" kini memakai Daimyo; bot Chapter I berhenti
di Guardian. Tes baru: segel jembatan, isi benteng, bidikan dan panah,
langkah keluar jalur, gulingan dan tembok, pemanah mundur, pola Daimyo,
murka dan akhir, kit petarung, pengangkatan simpanan v2, dan bot benteng.

Bot benteng (`siege` di `tests/game.test.ts`), keputusan tiap 100–500 ms,
mulai di lentera pertama setelah Guardian:

| Bot | Hasil |
| --- | --- |
| Naif (tiga petarung × 300/400/500 ms) | tidak pernah tersisa ransum; HP terendah ≤ 34; 4 dari 9 gugur |
| Terampil, Ronin | menang di 300, 400, 500 ms |
| Terampil, Biksu | menang di 400 dan 500 ms; di 300 ms bot tersangkut di sudut tembok |
| Terampil, Kunoichi | menang di 300, 400, 500 ms |

Bot terampil tidak pernah gugur di ketiga kecepatan itu. Waktu habis
(400 detik) terjadi karena bot sederhana tersangkut di sudut atau terlalu
pasif menghadapi Daimyo yang murka, bukan karena serangan yang tidak bisa
dihindari.

**Browser.** Build produksi di Chromium (SwiftShader), tanpa galat konsol:

- Jalan dari lentera jembatan ke halaman luar, pertarungan dengan pemanah
  dan roh, halaman tengah, gerbang dalam, dan Peta Benteng (desktop
  1280×800). Ponsel 390×844 di halaman Daimyo: judul wilayah "BENTENG
  KABUT", tujuan, bar Daimyo, dan tombol "Gema Kunoichi" muat.
- Pilihan petarung di desktop, ponsel tegak 390×844, dan ponsel mendatar
  844×390: keempat tombol ≥ 44 px dan di dalam layar. Memilih Biksu
  mengubah nama HUD dan tombol gema.
- Segel merah di jembatan terlihat dari gerbang utara lembah.
- Viewer khusus (`shots/viewer/duel.ts`) memotret jalur bidikan pemanah
  (terkunci), jalur terjangan dan kipas panah Daimyo, putaran tongkat Biksu,
  dan menara.
- Uji `file://` dari HTML mandiri: versi v0.19.0, pilihan petarung, peta,
  tanpa galat. Uji ini menemukan satu galat baru: menekan M di menu sebelum
  ada permainan membaca `g.p` yang belum ada. Sudah diperbaiki.

Profil (SwiftShader 1280×800, kamera diam, 20 frame):

| Tempat | Draw call/frame | Glyph | Waktu CPU/frame | Bangun chunk awal |
| --- | --- | --- | --- | --- |
| Lembah (0, 0) | 41 | 152 ribu | 2,3 ms | 248 ms |
| Jembatan (0, −21) | 41 | 104 ribu | 1,7 ms | 204 ms |
| Halaman tengah (0, −36) | 41 | 93 ribu | 2,7 ms | 183 ms |
| Halaman Daimyo (0, −48) | 41 | 99 ribu | 1,6 ms | 161 ms |
| Halaman Daimyo, grafis rendah | 37 | 59 ribu | 1,7 ms | 113 ms |

Chunk benteng paling penuh memakai 21% kapasitasnya, jadi tidak ada glyph
yang terpotong. `game.js` 2.827.617 → 2.847.851 byte.

**Dibanding video referensi.** Rekaman 2026-12-15 memperlihatkan ronin dari
dekat dengan aura elemen bergantian (api, petir, es, cahaya suci, dash roh)
dan pantulannya di air. Keduanya belum ada di game ini.

Yang belum diperiksa: perangkat ponsel sungguhan, GPU fisik, dan permainan
manusia di benteng. Seluruh angka keseimbangan benteng berasal dari bot.

### Aura elemen, roh, dan pantulan air · 15 Desember 2026

Versi 0.20.0. Permintaan: "pasang semua skill yang dibutuhkan agar game ini
sama atau bahkan di atas kualitas video itu", merujuk rekaman
`Recording 2026-12-15 151241.mp4`. Rekaman itu memperlihatkan ronin dari dekat
dengan lima keadaan bergantian: roh biru, api, petir, es, dan cahaya suci. Ada
juga pantulannya di kolam.

Skill yang dipasang (`npx skills add … -g -y`) dan dibaca sebelum dipakai:

| Skill | Install | Dipakai untuk |
| --- | --- | --- |
| `mengto/skills@create-game-vfx` | 2,7K | spesifikasi tiap efek (pemicu, makna, batas, bersih-bersih) |
| `mengto/skills@game-dev-combat-animation` | 1,5K | aturan lengan dan senjata. Skrip `install.sh`-nya khusus proyek Thornvigil, jadi tidak dijalankan. |
| `cesartevisual/threejs-skills@threejs-particles` | 1,3K | partikel dari slot tetap dan acak berbenih |
| `iart-ai/webgl-animation-skills@shader-glsl` | 4,7K | uniform warna cahaya di shader glyph |
| `cloudai-x/threejs-skills@threejs-performance` | 23,5K | ukur draw call dan glyph sebelum dan sesudah |
| `gamedev-skills/awesome-gamedev-agent-skills@level-design` | 26,6K | rujukan desain area |
| `mengto/skills@design-game-encounters` | 2,5K | rujukan desain encounter |

Skill terpasang di ruang kerja sesi ini (`~/.claude/skills`), bukan di akun
claude.ai pengguna.

**Elemen.** Tombol 1–4 (sentuh: tombol _Elemen_) mengikat satu elemen ke
senjata selama 10 detik. Biayanya 25 stamina, lalu perlu pulih 8 detik.

- Api membakar 3 × 6 damage.
- Petir melompat ke musuh lain dalam 4,2 unit dengan 50% kekuatan pukulan.
- Es memperlambat seluruh jam musuh ke 60% selama 3 detik: langkah,
  ancang-ancang, dan bidikannya.
- Cahaya memulihkan 4 atau 8 HP per pukulan.

Luka elemen tidak memicu hitstop, stagger, atau serangan balik roh. Luka itu
memakai event sendiri (`burn`, `zap`), sehingga angka dan suaranya berbeda.

**Aura.** Modul baru `src/aura.ts` menggambar aura dari glyph. Setiap
partikel adalah fungsi waktu dan indeksnya, jadi tidak ada alokasi per frame
dan tidak ada `Math.random`.

- Api: lidah api tiga glyph di tepi topi, bahu, lengan, dan tangan, plus
  percikan.
- Petir: cabang zig-zag yang digambar ulang tiap 0,075 detik dan berkedip,
  plus lingkar pucat di atas topi.
- Es: kristal berputar pelan dan berkelip, es di tepi topi, salju turun.
- Cahaya: tiang cahaya pendek naik di sekitar kepala dan bahu, kilau emas,
  lingkar cahaya di atas topi.
- Roh: saat berguling, glyph biru berputar naik dan mengalir dari kepala.

Cahaya yang dibawa petarung kini lewat uniform `carry` dan berganti warna
sesuai aura, sehingga rumput di sekitarnya ikut tersiram. Overlay menambah
halo di kepala dan tubuh. Musuh yang terbakar atau membeku membawa aura kecil.
Petir yang melompat digambar sebagai garis bergerigi di antara dua musuh.
Ronin kini memakai tepi topi dan tali obi emas seperti di rekaman.

**Pantulan.** `Batch.mirror()` menyalin glyph figur yang berdiri di dekat
kolam, sungai, atau parit ke bawah permukaan air. Salinan itu dibuat lebih
gelap dan kebiruan, dan beriak. Karena kamera menatap 45°, titik sedalam d
tampil di permukaan yang d unit lebih dekat ke kamera. Pantulan hanya digambar
di tempat permukaan itu memang air. Tidak dipakai di grafis rendah. Batch
figur dinaikkan dari 36.000 ke 52.000 glyph.

**Tes.** 103 tes lulus. Empat tes baru: biaya, durasi, dan pemulihan ikatan;
api membakar tiga kali dan petir melompat ke roh kedua; es memperpanjang
ancang-ancang roh sebesar 1/0,6 dan cahaya memulihkan 8 HP pada tebasan berat;
api bisa menjatuhkan musuh dan XP tetap dihitung.

**Browser.**

- Viewer `shots/viewer/aura.ts` memotret kelima aura dari dekat di tepi
  kolam. Lembar `shots/v20/banding.jpg` menjajarkannya dengan frame rekaman.
- Tombol Elemen di ponsel tegak 390×844 dan 360×740, mendatar 844×390, dan
  desktop: tingginya ≥ 44 px, berada di dalam layar, tidak menimpa HUD, dan
  mengikat elemen saat diketuk atau saat tombol 3 ditekan.
- Di ponsel tegak tombol itu ditaruh di samping Gema dengan teks pendek.
  Versi pertama yang ditaruh di atas Gema menimpa baris petunjuk.
- Audit UI ponsel (empat ukuran) tidak menemukan masalah baru.
- Satu tumpang tindih lama tercatat: di 360×740, kotak baris petunjuk
  menyentuh tombol Simpan. Ini sudah ada sebelum versi ini dan belum diubah.

Biaya (SwiftShader, viewer dari dekat di tepi kolam, 10 frame): figur dengan
pantulannya 3.054 glyph dan 1,0 ms CPU per frame. Dengan aura menjadi
3.484–3.924 glyph dan 2,0–2,5 ms CPU. `game.js` 2.847.851 → 2.857.546 byte.
Rekaman 20 detik `Aura elemen v0.20.0.mp4` menunjukkan roh saat berguling,
lalu keempat elemen di tepi kolam dengan pantulannya.

Yang belum diperiksa: perangkat dan GPU sungguhan, serta keseimbangan elemen
melawan Daimyo oleh bot. Bot benteng tidak memakai elemen, jadi angka
keseimbangan di atas tidak berubah.

### Sosok ronin seperti rujukan · 15 Desember 2026

Versi 0.21.0. Permintaan: "sosok manusianya kamu samain kayak gini", dengan
lembar banding rekaman rujukan dan aura v0.20. Sosok rujukan tinggi dan
ramping, berjubah hitam panjang yang dipenuhi baris huruf putih, memakai kasa
berpinggiran emas dengan lambang putih, dan bertali emas di pinggang.

Pencarian skill (`npx skills find`):

| Skill | Install | Keputusan |
| --- | --- | --- |
| `iart-ai/web-animation-skills@ascii-animation` | 6K | Dipasang dan dibaca. Kontras kecerahan glyph-nya sejalan dengan huruf terang di atas cincin gelap |
| `img2threejs/img2threejs@img2threejs` | 4K | Dipasang, tidak dipakai: butuh kredit Tripo berbayar, dan kunci API tidak ada |
| Skill desain karakter lain | ±600–780 | Tidak dipasang: install sedikit dan tidak untuk figur glyph |

**Perubahan** (`src/actors.ts`, `src/scene.ts`, `src/fx.ts`, `src/ritual.ts`):

- Jubah menggantikan hakama ronin: 24 cincin dari pinggang ke pergelangan kaki,
  cincin hitam dengan cincin huruf putih (N Z S B E K) setiap tiga baris.
  Badan dan lengan baju memakai kain yang sama.
- Tali emas di pinggang dengan simpul menggantung.
- Kasa berbentuk kerucut dangkal dengan pinggiran emas sebagai cincin terlebar,
  garis gelap dan terang berselang, dan lambang putih di puncak. Kasa sedikit
  dicondongkan ke kamera dan menutupi wajah. Mata tidak digambar.
- Gambar ronin ditarik 1,13× ke atas dari tanah (`TALL`). Rangka, hit, dan
  ragdoll tidak berubah. Halo gema di `ritual.ts` ikut dinaikkan.
- Syal ronin dihapus karena sosok rujukan tidak memilikinya.
- Huruf N, Z, S, B, E, K ditambahkan ke atlas glyph. Sebelumnya huruf di luar
  atlas tampil sebagai titik.
- Kamera ortografis menurunkan kemiringan dari 45° ke 30° saat pembesaran naik
  dari 1,3 ke 2,5. Proyeksi, pemilahan chunk, jangkauan pantulan air, dan
  tanda telegraf di `fx.ts` mengikuti kemiringan itu. Saat bermain biasa
  (pembesaran 1) kamera tetap 45°.

**Tes.** `tsc` bersih, Prettier bersih, 103 tes lulus.

**Browser.**

- Viewer `shots/viewer/aura.ts` dari dekat (pembesaran 3), tanpa aura dan
  dengan api serta petir, dijajarkan dengan frame rujukan. Siluet, jubah, kasa,
  dan tali terbaca seperti rujukan.
- Jarak bermain (pembesaran 1 dan 1,6): jubah bergaris, kasa, dan tali emas
  tetap terbaca dari kamera 45°.
- Duel Daimyo 8 detik (`film19`): figur berjalan dan bertarung tanpa galat.
- Mode Latihan di ponsel 398×649 sampai bidikan Gema Ronin: kamera mendekat
  dan miring ke 30°, gema merah terurai menjadi glyph, tanpa galat.

Biaya (SwiftShader, 10 frame): dari dekat tanpa aura 3.158 glyph dinamis dan
1,9 ms CPU per frame (v0.20: 3.054 dan 1,0 ms). Dengan aura api 3.510 glyph
dan 1,7 ms. Pada pembesaran 1, 3.737 glyph dan 2,5 ms. `game.js`
2.857.546 → 2.859.123 byte.

Yang belum diperiksa: perangkat dan GPU sungguhan. Biksu dan kunoichi tidak
diubah.

### Bentuk fisik ronin disesuaikan lagi · 15 Desember 2026

Versi 0.22.0. Permintaan: "bentuk fisiknya coba dipasin lagi". Frame rekaman
rujukan (detik 7,4, 9,6, dan 13,4) dijajarkan dengan tangkapan viewer pada
rasio aslinya, lalu proporsi diukur sebagai bagian dari tinggi figur H:

| Ukuran | Rujukan | v0.21.0 | v0.22.0 |
| --- | --- | --- | --- |
| Lebar kasa | 0,27 H | 0,39 H | ±0,30 H |
| Lebar bahu dengan lengan baju | 0,38–0,41 H | 0,45 H | ±0,40 H |
| Kaki terlihat di bawah jubah | ±0,06 H | ±0,03 H | ±0,06 H |
| Lebar ujung jubah / lebar bahu | ±0,72 | ±0,69 | ±0,77 |

**Perubahan** (`src/actors.ts`):

- Kaki digambar 1,4× lebih panjang dan badan 1,06× (`LEGS`, `TRUNK`), bukan
  peregangan rata 1,13×. `TALL` tetap diekspor sebagai tinggi kepala untuk
  halo di `ritual.ts`.
- Kasa: piringan datar berjari-jari 0,33 (sebelumnya kerucut 0,455) yang duduk
  tepat di atas bahu. Permukaannya kisi anyaman salib abu-abu di atas hitam,
  bukan cincin putih, jadi tidak lagi menyatu dengan jubah. Pinggiran emas
  dua lapis, mahkota gelap kecil, lalu lambang putih.
- Kepala di bawah kasa tinggal kerah dua cincin.
- Kain: setiap dua cincin ada satu baris huruf atau garis putih yang lebih
  kecil (0,088), sebelumnya huruf besar setiap tiga cincin. Ini menambah sekitar
  230 glyph per ronin.
- Kerah putih bersilang dari dada ke sabuk. Sabuk emas naik dua cincin.
- Jubah melebar ke ujung. Ujungnya naik supaya sepatu putih terlihat.
- Lengan baju sedikit lebih ramping.

**Tes.** `tsc` bersih, Prettier bersih, 103 tes lulus.

**Browser.**

- Viewer dari dekat (pembesaran 3), tanpa aura dan dengan petir, dijajarkan
  dengan rujukan. Ada juga potongan dekat bagian kasa dan badan atas.
- Jarak bermain (pembesaran 1 dan 1,6): kasa berpinggiran emas, jubah
  bergaris, dan sepatu tetap terbaca.
- Mode Latihan di ponsel 398×649 sampai bidikan Gema Ronin: gema merah
  berjubah, ronin dari dekat dengan kasa baru, tanpa galat.

Biaya (SwiftShader, 10 frame, angkanya naik-turun antar-run): dari dekat
3.354 glyph dinamis dan 1,2–2,6 ms CPU per frame (v0.21: 3.158 dan 1,9 ms).
Pada pembesaran 1, 4.327 glyph dan 2,6–4,5 ms (v0.21: 3.737 dan 2,5 ms),
karena pantulan di air juga menggambar ulang ronin. `game.js`
2.859.123 → 2.859.668 byte.

Yang belum diperiksa: perangkat dan GPU sungguhan, serta ragdoll ronin dengan
kaki yang lebih panjang.

### Kain ronin serapat rujukan · 15 Desember 2026

Versi 0.23.0. Permintaan: "improve lagiii" dengan /find-skills.

Pencarian skill: `vibe-motion/skills@disney-animation-rule-skill` (2,1K
install) dipasang dan dibaca. Aturannya (gerak sekunder mulai dan berhenti
lebih lambat dari gerak utama) sudah dipenuhi ujung jubah yang tertinggal di
belakang arah gerak, jadi kodenya tidak diubah. Hasil lain ("procedural
character", "ascii 3d", "glyph render") tidak cocok atau sudah terpasang.

**Perubahan.** Kain jubah ronin di rujukan kira-kira separuh putih. Di
v0.22.0 kainnya masih lebih banyak hitam.

- Badan dan lengan baju: setiap cincin membawa baris huruf rapat
  (`NZNSBN`, 0,085, gain 1,05).
- Rok: setiap cincin membawa garis `=-=-`, dengan huruf setiap empat cincin.
- Kerapatan penuh hanya saat kamera mendekat (pembesaran di atas 1,3). Scene
  mengirim `near` ke `figure()`. Saat bermain biasa hanya separuh baris,
  jadi biayanya sama dengan v0.22.0.

**Tes.** `tsc` bersih, Prettier bersih, 103 tes lulus.

**Browser.** Viewer dari dekat dijajarkan dengan frame rujukan 13,4 detik.
Percobaan pertama terlalu putih karena bloom, lalu gain huruf diturunkan.
Jarak bermain tetap terbaca.

Biaya (SwiftShader): dari dekat 4.263 glyph dinamis (v0.22: 3.354) dan
1,6–2,8 ms. Pada pembesaran 1, 4.327 glyph, sama dengan v0.22. `game.js`
2.859.668 → 2.859.777 byte.

Yang belum diperiksa: perangkat sungguhan, bidikan Gema dari mode Latihan, dan
klip film.

### Mode Lihat dan 60 fps · 15 Desember 2026

Versi 0.24.0. Permintaan: "bisa zoom dll, jadi view mode nya. terus smooth
60 fps".

**Mode Lihat** (`src/view.ts`, `src/main.ts`, `src/index.html`,
`src/ui.css`):

- Dibuka dengan `V` atau tombol kaca pembesar. Simulasi berhenti, tetapi jam
  scene tetap jalan untuk angin, api, dan aura.
- Zoom 0,75–3,5× lewat roda, `+`/`-`, atau cubitan. Geser sampai 10 m lewat
  seret atau `WASD`. `R` reset, `V`/`Esc` keluar.
- Zoom meluncur di ruang log, geseran meluncur eksponensial. Keluar juga
  meluncur balik ke kamera main.
- `Scene.render()` menerima `pan`. Gesture dipasang di `#play` karena section
  itu berada di atas kanvas. Pada percobaan pertama dipasang di `#lens`, dan
  roda tidak sampai.
- Rotasi kamera tidak dibuat: proyeksi, culling chunk, dan cahaya bulan
  menganggap kamera selalu menghadap utara.

**60 fps** (`src/scene.ts`, `src/main.ts`):

- Streaming chunk diberi jatah 2,5 ms per frame, disiapkan lebih dulu di
  pinggir layar, dan detail lama tampil sementara saat tingkat detail
  berganti. Sebelumnya beberapa chunk bisa dibangun sekaligus dalam satu
  frame.
- Resolusi dinamis: `Scene.sharpen()` menurunkan rasio piksel 10% per
  langkah, paling rendah 60%, jika frame lebih lama dari 1/50 detik selama
  sekitar 3 detik. Tidak naik lagi dalam sesi yang sama.

**Tes.** `tsc` bersih, Prettier bersih, 105 tes lulus. Ada 2 tes baru di
`tests/view.test.ts`: batas zoom dan geser, serta peluncuran ke tujuan dan
kembali tanpa lompatan.

**Browser** (`shots/view23.mjs`, 1280×800 dan ponsel 390×844 sentuh):

- `V` atau ketuk tombol membuka mode, dan bilah muncul.
- Roda dan seret di desktop memberi zoom 3,5× dengan geseran.
- Keluar mengembalikan HUD. Tidak ada galat.

Audit UI di empat ukuran tidak menemukan tumpang-tindih baru dengan tombol
lihat.

**Ukuran fps.** SwiftShader di workspace hanya memberi 3–6 fps karena GPU-nya
perangkat lunak. Profil CPU (`shots/prof23.mjs`, build tanpa minify)
menunjukkan 98% waktu ada di `(program)`, yaitu rasterisasi, bukan JS.
Waktu JS per frame saat berjalan: p50 7 ms dan p95 11 ms di CPU container.
60 fps sungguhan belum bisa diukur di sini. Angka fps di bilah Mode Lihat
dibuat untuk dicek di perangkat. Penurun resolusi juga belum teruji di
perangkat lambat, karena di SwiftShader setiap frame melebihi 0,1 detik dan
dianggap hentakan.

### Tahap 0 dan 1 PRD dua mode · 16 Desember 2026

Branch `claude/dua-mode-tahap-0-1`, dari `claude/chapter-i-polish`. Rencana:
`docs/superpowers/plans/2026-12-16-tahap-0-1.md`.

Skill: 12 dari `cloudai-x/threejs-skills` dan 5 dari
`majidmanzarpour/threejs-game-skills` dipasang di level pengguna workspace,
bukan di repo. Semua SKILL.md dipindai untuk instruksi berisiko; temuannya
hanya rujukan ke pemeriksa kunci API untuk aset eksternal, dan itu tidak
dipakai. Lima skill dari paket kedua sama persis dengan salinan yang sudah
ada. Yang dibaca untuk tahap ini: fundamentals, geometry, materials,
lighting, dan performance (bagian kesalahan umum, bayangan, dan pengukuran).

**Tahap 0**

- `Forsaken-World.html` di akar repo kini build standalone v0.24.0.
  Sebelumnya v0.5.3. Uji asap file:// tanpa galat.
- Tumpang tindih di 1280×720: strip tombol di bawah berada di tengah dan
  menimpa tombol Gema Ronin (36×32 px). Strip kini mulai di kanan kluster kiri
  bawah. Di 390×844, label wilayah menyentuh panel status 4 px, lalu
  diturunkan ke 12rem. Skrip ukur (`shots/layout25.mjs`) memeriksa setiap
  pasangan elemen HUD yang terlihat. Di 1280×720, 1366×768, 1920×1080, dan
  390×844 tidak ada yang saling menutupi. Audit UI ponsel lama tidak
  menemukan temuan baru.
- Menunggu izin: hapus video 19,8 MB, satukan `Milestones/` dan
  `milestones/`, merge ke `main`.

**Tahap 1**

- `src/tokens.css` berisi palet PRD. `tests/tokens.test.ts` memeriksa:
  - nilai palet;
  - kontras di atas dasar ≥ 4,5:1 untuk teks, redup, aksi, dan emas;
  - bahaya ≥ 3:1, karena hanya dipakai untuk bar dan ikon;
  - teks di atas panel dan blok merah, dan teks di atas tombol aksi;
  - durasi 0 ms saat "kurangi gerak".
- Mockup Beranda, HUD, dan Jeda (`docs/mockups/`) ditangkap di 1280×720 dan
  390×844. Tidak ada teks terpotong, tidak ada yang keluar layar, dan tidak ada
  teks di bawah 12 px. Percobaan pertama punya dua masalah, dan keduanya
  diperbaiki:
  - Beranda desktop: menu kedua menabrak deret petarung. Menu dipindah ke
    bilah atas.
  - Ponsel: bagian Beranda saling timpa, dan bar bos HUD tertutup tombol.
    HUD ponsel kini memakai joystick dan tombol bulat.
- Prototipe 3D (`dist/prototype3d.html`) dengan SwiftShader di 1280×720 dan
  390×844, tanpa galat:
  - 49–53 draw call dan sekitar 49 ribu segitiga, di bawah anggaran 150 dan
    200 ribu;
  - satu lampu berbayangan 1024 px;
  - `dist/` tanpa ZIP 3,53 MB.

  Tiga percobaan sebelumnya:
  - roh tertutup Ronin dari kamera belakang, jadi letaknya digeser ke kanan
    depan;
  - jubah seperti rok pendek, jadi dibuat jubah panjang dari dada;
  - roh seperti manekin, jadi diberi kain kafan robek dan mata merah.

**Tes.** `tsc` bersih, Prettier bersih, 112 tes lulus. Sebelumnya 105; yang
baru adalah 3 tes token dan 4 tes 3D: `segment()` dan `supports3d()`.

Yang belum diperiksa: fps di GPU sungguhan (SwiftShader hanya 4–10 fps),
ponsel sungguhan, dan gerak prototipe sebagai video. Yang ditangkap hanya
momen yang ditahan.

### Tahap 1A PRD revisi 2 · 16 Desember 2026

Sudut pamer 3D (`dist/showcase3d.html`) berisi Ronin dan yūrei dari
manekin Quaternius CC0 yang diberi pakaian lewat kode, plus torii,
ishidoro, dan jalan setapak. Rincian ada di `artifacts/final-evidence.md`.

**Yang diperiksa**

- Build bersih, `tsc` bersih, Prettier bersih, 115 tes lulus. Sebelumnya
  112; tiga yang baru ada di `tests/garb.test.ts`.
- Render putar kedua tokoh dari empat sudut, di halaman uji.
- Tujuh tangkapan 1280×720 dengan SwiftShader, tanpa galat:
  - 110–113 draw call dan 290–296 ribu segitiga, di bawah batas 150 dan
    300 ribu;
  - metrik inspector lolos semua ambang: entropi 5,6–6,7, tepi 0,42–0,51,
    kontras 64,6–115,5.
- Main lewat input berskrip:
  - tebasan kena dan roh terpental;
  - tiga tebasan membuat roh larut, lalu ia kembali;
  - penguncian arah ringan bekerja;
  - tekan yang datang di akhir serangan disimpan untuk serangan berikutnya.
- Rekaman gerak 13 detik, 30 fps, dengan jam halaman dimajukan per bingkai.

**Cacat yang ditemukan dan diperbaiki**

- Pakaian bergeser 0,9 m. Penyebabnya, meshopt menguantisasi posisi dan
  memindahkan skalanya ke inverse bind matrix. Kini pakaian memakai bind
  matrix tersendiri.
- Katana mengecil jadi 1 cm, karena atribut int16 ternormalisasi terpotong
  saat ditransformasi. Kini disalin ke float dulu.
- Kotak putih muncul saat kena. Lampu roh berada 5 cm di depan jubahnya,
  sehingga terjadi titik HDR ribuan kali lipat. Lampu dipindah ke depan
  atas, dan ditambah pass penjaga HDR (NaN, Inf, batas 10) sebelum bloom.
- Jejak tebasan ikut menutupi gerakan angkat pedang. Kini jejak dipudarkan
  per sampel di luar jendela tebasan (s 0,34–0,6).
- Rambut yūrei terbaca seperti tudung karena klip zombie membungkuk.
  Ditambah lapisan peredam untuk kepala, leher, dan tulang punggung.
- Kontras tangkapan kamera utama 58,4, di bawah 60. Eksposur dinaikkan
  menjadi 1,45 dan bulan menjadi 2,7.

**Yang belum diperiksa**: fps di GPU sungguhan dan ponsel. Kendali sentuh
untuk sudut ini belum ada.

### Tahap 1A+ PRD v3 · 16 Desember 2026

Tujuh perbaikan dari tabel "Hasil Tahap 1A" di PRD v3 untuk sudut pamer 3D
(`dist/showcase3d.html`). Rincian dan rapor ada di
`artifacts/final-evidence.md`.

**Yang diperiksa**

- `npm run check` bersih, Prettier bersih, `npm test` 116 tes lulus.
  Sebelumnya 115; yang baru adalah tes campuran klip di
  `tests/actors.test.ts`. `npm run build` bersih.
- Sepuluh tangkapan dengan SwiftShader, tanpa galat:
  - ukuran 1280×720 dan 390×844;
  - 112–120 draw call dan 282–295 ribu segitiga (`?q=low`: 73 dan 186 ribu);
  - Ronin 37–39% tinggi layar di kamera main, diukur dari verteks berpose;
  - entropi 6,3–7,1, tepi 0,49–0,62, kontras 67–94;
  - petak polos terbesar ≤ 6,9%, sel nyaris hitam ≤ 2,4%;
  - piksel putih penuh 0% saat kontak.
- HUD di 1280×720, 1366×768, 1920×1080, dan 390×844: tanpa tumpang tindih,
  tanpa teks terpotong. Huruf terkecil 14 px di desktop dan 12 px di
  ponsel. Transisi CSS dimatikan saat cek supaya keadaan akhir yang diukur.
- Main lewat input berskrip pada 60 Hz:
  - diam, jalan, lari, siaga;
  - kena cakar: Ronin terhuyung;
  - tiga tebasan: roh terlempar dan bangun dua kali, lalu rebah dan larut;
  - Mode Lihat dan zoom.
  Rekaman 30 fps disambung dengan rol klip Ronin di meja putar (diam,
  jalan, lari, serang, kena, roboh).

**Cacat yang ditemukan dan diperbaiki**

- Daun maple tampak lavender di sisi yang terkena cahaya bulan dan cahaya
  tepi. Penyebabnya kilau spekular kartu daun pada sudut miring. Material
  daun diganti Lambert yang matte.
- Klip yang sama muncul dua kali dalam crossfade, misalnya roh kena lagi
  saat masih terlempar. Entri terakhir menimpa bobot yang pertama, sehingga
  tokoh jatuh ke pose bind dan berdiri kaku. Kini bobotnya dijumlahkan. Bug
  ini sudah ada sejak 1A.
- Roh yang terlempar rebah, lalu melompat berdiri dalam 0,2 s. Kini ia
  bangun dengan klip LayToIdle.
- Di 390×844, pelat yūrei menimpa nama tempat. Di layar sempit pelat
  dipindah ke kanan atas.
- Cek HUD lama melewatkan pelat yang sedang transisi (opasitas mendekati
  0 di SwiftShader). Kini transisi dimatikan saat cek.

**Yang belum diperiksa**

- fps di GPU sungguhan dan di ponsel sungguhan. Kendali sentuh belum ada.
- `python3 -I release.py` tidak dijalankan pada tahap ini.
- `dist/` tanpa aset 3D 5,11 MB, 0,11 MB di atas batas desimal. Selisih
  ini hilang jika `prototype3d.js` yang usang dihapus (menunggu izin).

### Tahap 1B PRD v3 · 17 Desember 2026

Mode ASCII (A-1 sampai A-6) di sudut pamer Gerbang Roh, dengan tombol
pengganti mode sementara. Rincian dan rapor ada di
`artifacts/final-evidence.md`.

**Yang diperiksa**

- `npm run check` bersih, Prettier bersih, `npm test` 118 tes lulus
  (sebelumnya 116; dua tes baru untuk urutan kerapatan huruf di
  `tests/ascii.test.ts`). `npm run build` bersih.
- Delapan pasang tangkapan 3D dan ASCII dari kamera dan keadaan yang sama
  (1280×720, 390×844, 844×390), tanpa galat konsol: 108–120 draw call dan
  271–295 ribu segitiga.
- Ganti mode lewat T, tombol, dan `?mode=ascii`. Enam kali ganti: tidak ada
  permintaan jaringan baru, jumlah geometri, tekstur, dan program tetap.
- Tombol mode tidak menimpa HUD lain di 1280×720, 1366×768, 1920×1080,
  390×844, dan 844×390.
- A-1 diukur dengan identitas huruf per sel dunia, dengan kontrol huruf
  dikocok ulang. A-2, A-3, A-5, dan A-6 diukur dari tangkapan (warna,
  topeng tokoh, salinan hitam-putih, topeng tanda cakar).
- Main lewat input berskrip pada 60 Hz, tiap bingkai digambar di kedua
  mode: maju, cakar dengan tanda di tanah, kena, tiga tebasan, larut.

**Cacat yang ditemukan dan diperbaiki**

- Punggung bukit jauh yang dijadikan huruf tampak seperti dinding teks.
  Kini ia tetap siluet polos di lapis atas.
- Garis tepi di semua benda membuat adegan seperti gambar garis. Kini garis
  tepi hanya untuk tokoh (ditandai lewat alfa citra adegan).
- Kabut ASCII tidak menggelap: `FogExp2` menyalin warnanya sendiri, jadi
  mengubah objek warna asal tidak berpengaruh. Kini warna kabut adegan ikut
  diubah.
- Huruf berkedip saat kamera bergerak: sekitar 7% sel berganti huruf per
  bingkai sebelum perbaikan ini. Terang huruf kini dibaca dari level mip seukuran huruf,
  urutan kerapatan dipangkas ke 10 tingkat, dan rumput serta daun memakai
  alpha-to-coverage. Sisa: 2,4–4,0%.
- Ukuran kedip pertama (blok gambar yang dicocokkan) ternyata buta: huruf
  yang dikocok ulang pun hampir tidak terdeteksi. Diganti uji identitas
  huruf per sel dengan kontrol.
- Mip huruf diambil dari kisi sel yang melompat di batas oktaf, sehingga
  muncul garis buram. Kini diambil dari laju bidang dunia.

**Yang belum diperiksa**

- Biaya Mode ASCII di GPU sungguhan dan di ponsel sungguhan.
- `python3 -I release.py` tidak dijalankan pada tahap ini.

### Tahap 1B putaran 2 · 17 Desember 2026

Putaran pertama 1B dinilai 2,25, di bawah ambang 2,3 PRD, dan masih ada
kedip huruf. Putaran ini memperbaikinya sebelum diajukan lagi.

**Yang diubah**

- Huruf per bahan: bahan menulis jenisnya (tokoh, tanaman, kayu, batu,
  tanah) ke alfa citra adegan; tiap jenis punya set huruf sendiri dengan
  tinta yang sama per tingkat terang. Nama bahan torii dan lentera
  ditambahkan di `props.ts` supaya bisa dikenali; kabut tipis dan kabut
  tanah memakai blending yang menjaga alfa di bawahnya (warna tidak
  berubah).
- Latar jauh: mulai 16 m, kabut menjadikan permukaan jauh taburan huruf
  samar biru; punggung bukit kembali dijadikan huruf (huruf tanah).
- Ingatan per sel: pass huruf menulis tingkat terang dan identitas tiap sel
  ke target kedua; bingkai berikutnya memakai tingkat lama sampai terangnya
  bergeser 0,85 tingkat.

**Yang diperiksa**

- `npm run check`, Prettier, `npm test` (120 tes lulus; empat tes urutan
  huruf, dua di antaranya baru untuk set huruf per bahan), `npm run build`.
- Delapan pasang tangkapan 3D dan ASCII, tanpa galat konsol: draw call dan
  segitiga sama dengan putaran 1.
- Ganti mode enam kali: permintaan, geometri, tekstur, dan program tetap.
  Tombol mode bersih di lima ukuran.
- Uji identitas huruf: 1,13% sel berganti huruf per bingkai saat kamera
  berputar dan 0,97% saat bergeser (putaran 1: 4,0% dan 2,4%), dengan
  kontrol 49,6%.

**Cacat yang ditemukan dan diperbaiki**

- Set huruf per bahan memetakan tingkat terang menurut urutan di dalam set,
  sehingga tanah yang setnya kaya huruf kecil jadi lebih gelap dan kolam
  lentera hilang (entropi turun ke 2,2–3,2). Kini tiap tingkat memilih
  huruf bahan yang tintanya terdekat dengan huruf lengkap; ukuran kembali
  ke 2,6–3,9.
- Bukit jauh yang dijadikan huruf tampak seperti baris teks. Kini hurufnya
  disebar (separuh sel kosong) dan memakai tinta tersamar.
- Ingatan sel dibaca di piksel sendiri, sehingga piksel di tepi sel kadang
  membaca sel tetangga (1,4% sel masih berkedip). Kini dibaca di pusat sel.

**Yang belum diperiksa**

- Biaya Mode ASCII di GPU sungguhan dan di ponsel sungguhan.
- `python3 -I release.py` tidak dijalankan pada tahap ini.

## Tahap 1C PRD v3 · 17 Desember 2026

Mockup UI versi 2 di `docs/mockups/v2/`: Beranda, Pilih Petarung, HUD, Jeda,
dan tampilan ponsel, di atas render 3D dan ASCII dari sudut pamer.

**Yang diperiksa**

- Empat layar di 1280×720, 1366×768, 1920×1080, dan 390×844, kedua mode,
  di Chromium tanpa layar: tidak ada teks di bawah 14 px di desktop atau
  12 px di ponsel, tidak ada kontrol di bawah 44 px, tidak ada kelompok yang
  saling menutupi, tidak ada teks keluar layar, dan tidak ada permintaan
  gagal.
- Angka petarung dan jurus dicocokkan dengan `src/balance.ts`.
- `npm run check`, Prettier, `npm test`, dan `npm run build`.

**Cacat yang ditemukan dan diperbaiki**

- Bar bos menutupi baris tombol serang di 1280×720: tombol serang kini dua
  baris di kanan bawah.
- Di ponsel bar bos menutupi tombol Jeda: bar bos turun di bawah peta.
- Tombol saklar hanya 28 px tingginya: kini area sentuhnya 44 px.
- Angka hitung mundur Gema menimpa ikonnya: angka pindah ke bawah slot.

**Yang belum diperiksa**

- Kontras teks di atas render diperiksa dengan mata, bukan dengan alat.
- Pembaca layar, dan layar Tahap 2 lainnya (Pengaturan penuh, Cara Bermain,
  Tas, Peta, Prasasti, gugur dan menang, layar muat).

