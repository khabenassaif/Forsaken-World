# PRD Forsaken World: dua mode tampilan dan perombakan UI

Dec 16, 2026 · @ALFIRAAAAA

## Ringkasan

Forsaken World akan punya dua tampilan, Glyph dan 3D, di atas satu simulasi yang sama, plus antarmuka baru. Aturan main, format simpanan, dan 105 tes yang ada tidak berubah.

Empat keputusan yang perlu Anda setujui:

1. Mode 3D dibuat sebagai penggambar kedua. Badan tokoh disusun lewat kode di atas kerangka 16 sendi yang sudah ada, tanpa model unduhan di tahap awal.
2. Kamera 3D mengikuti petarung dari belakang-atas dengan arah tetap, jadi kontrol WASD tidak berubah.
3. Urutan kerja: rapikan repo, setujui contoh visual, rombak UI, lalu bangun 3D.
4. Skill yang dipasang: 12 dari cloudai-x/threejs-skills dan 5 dari majidmanzarpour/threejs-game-skills, tanpa kunci API berbayar.

Prompt asal terpotong setelah "sebelum aku". Dokumen ini hanya mencakup bagian yang terbaca.

## Kondisi sekarang

Versi terbaru, v0.24.0, hanya ada di branch claude/chapter-i-polish, 21 commit di depan main.

Isinya lembah dengan lima roh dan Ash Guardian, lalu Benteng Kabut dengan pemanah roh dan Daimyo. Ada tiga petarung (Ronin, Biksu, Kunoichi) dan empat elemen senjata.

| Bagian kode | Isinya sekarang | Artinya untuk dua mode |
| --- | --- | --- |
| Simulasi (src/game.ts) | Langkah tetap 60 Hz, tidak mengimpor three.js | Dipakai bersama, tidak ditulis ulang |
| Data dunia (src/world.ts) | Tinggi tanah, titik muncul, lentera, benda, air | Sumber yang sama untuk dunia 3D |
| Benteng (src/fortress.ts) | Fungsi gambar glyph untuk benteng; letak dan tabrakan dari world.ts | 3D perlu pembangun bangunan sendiri |
| Kerangka tokoh (src/skeleton.ts, src/ragdoll.ts) | Posisi sendi 3 dimensi per pose, plus ragdoll | Bisa menggerakkan tubuh 3D tanpa animasi baru |
| Penggambar (src/scene.ts, src/glow.ts) | Glyph lewat three.js, kamera ortografis 45°, cadangan Canvas 2D; pose tokoh juga dihitung di sini | Tampilan Glyph tetap; penghitung pose dipindah ke modul bersama |
| Efek layar (src/fx.ts) | Canvas 2D yang mencari posisi lewat scene.project() | Cocok untuk kamera miring saja, jadi 3D butuh efek tanah sendiri |
| Antarmuka (src/index.html, src/ui.css) | HTML dan CSS (1.626 baris), font Cinzel dan IBM Plex Mono | Dirombak di tempat, tanpa framework baru |

Pada 16 Desember: 105 dari 105 tes lulus, typecheck bersih, build berhasil, npm audit menemukan 0 kerentanan. Kecepatan gambar di perangkat ber-GPU belum diukur.

Masalah yang sudah diketahui:

- Forsaken-World.html di akar repo masih v0.5.3.
- Di layar 1280×720, tombol Gema Ronin menutupi petunjuk "WASD".
- Repo memuat video 19,8 MB, dan folder Milestones/ serta milestones/ hanya beda huruf besar.

## Tujuan dan batasan

Satu game dengan dua tampilan, Glyph (yang sekarang) dan 3D, serta antarmuka baru untuk keduanya.

1. Pemain memilih Glyph atau 3D, dan bisa berpindah di tengah permainan tanpa kehilangan progres.
2. Semua layar antarmuka memakai satu sistem desain baru.
3. Mode 3D memakai kemampuan three.js dari paket skill: geometri, material, cahaya, shader, animasi, dan post-processing.

Di luar cakupan:

- Menulis ulang aturan main, angka keseimbangan, atau format simpanan.
- Multiplayer, APK, area baru, atau bos baru.
- Menyalin aset, karakter, atau tata letak persis dari gambar referensi.
- Ganti teknologi. Proyek tetap TypeScript, three.js, dan esbuild, tanpa React.

Ukuran berhasil (angka kecepatan dan ukuran adalah usulan):

| Ukuran | Target |
| --- | --- |
| Progres saat ganti tampilan | HP, posisi, musuh, dan quest sama persis |
| Tes simulasi | 105 tes lama tetap lulus |
| Kecepatan Mode 3D | ≥ 60 fps di laptop ber-GPU terintegrasi, ≥ 30 fps di ponsel kelas menengah |
| Mode Glyph | Tidak lebih lambat dari sekarang |
| Tata letak | Tidak ada elemen saling menutupi di 1280×720, 1366×768, 1920×1080, dan 390×844 |
| Ukuran dist/ | ≤ 5 MB tanpa file ZIP (sekarang 3,2 MB) |

## Arah visual dari referensi

Arahnya dark fantasy: siluet berlapis, cahaya bara, dan HUD yang tipis. Referensi dipakai untuk suasana dan pola tata letak, bukan untuk disalin.

_image: Enam gambar referensi: portal game terang, situs Demon Awaken, lembar siluet senja, arena siluet, pertarungan bos 3D, dan HUD shooter di ponsel_

| Referensi Anda | Yang diambil | Diterapkan di |
| --- | --- | --- |
| Portal game terang (biru-kuning) | Banner utama dengan satu tombol besar, kartu karakter berderet | Beranda, Pilih Petarung |
| Situs "Demon Awaken" (merah-hitam-putih) | Judul tebal berukuran besar, blok warna tegas, kartu koleksi | Beranda, Jeda, layar menang dan gugur |
| Lembar siluet senja (oranye, merah, biru tua) | Siluet gelap di depan langit berwarna, tiap tempat punya palet sendiri | Palet berbeda untuk lembah dan Benteng Kabut di 3D |
| Arena siluet berlapis | Tiga lapis kedalaman: depan gelap, tengah, latar berkabut | Kabut dan latar jauh di 3D |
| Pertarungan bos 3D | Cahaya bara hangat, bos menjulang, HP kiri atas, bar bos bawah | Suasana dan HUD pertarungan bos |
| HUD shooter di ponsel | Joystick kiri, tombol bulat kanan, minimap kanan atas | HUD sentuh |
| Portofolio GamePill | Grid kartu, tab filter, judul kapital tebal dengan label kategori | Pilih Petarung dan menu berkartu |

Palet usulan, diputuskan lewat mockup di Tahap 1:

| Peran | Warna | Kontras di atas dasar | Dipakai untuk |
| --- | --- | --- | --- |
| Dasar | #0E0C0D | — | Latar layar dan panel |
| Teks | #F2EDE6 | 16,7:1 | Semua teks utama |
| Bahaya | #C02B2B | 3,4:1 | Bar HP dan ikon saja, bukan teks kecil |
| Aksi | #E8762C | 6,6:1 | Tombol utama dan fokus |
| Emas | #E0B567 | 10,2:1 | Lentera, souls, kemajuan |

Dari halaman GamePill hanya teks dan susunannya yang dibaca. Warna dan gaya visualnya belum dilihat.

## Pendekatan yang dipertimbangkan

Yang disarankan adalah A: penggambar 3D kedua dengan badan yang dibentuk lewat kode. Itu perubahan terkecil yang tetap memberi dua mode penuh.

| Pendekatan | Isinya | Untung | Rugi |
| --- | --- | --- | --- |
| A. Penggambar kedua, badan dari kode (disarankan) | Simulasi sama; bentuk dasar ditempel pada kerangka 16 sendi | Aturan, gerak, dan waktu serang bisa sama; tanpa urusan lisensi aset | Tampilan bergaya low-poly, bukan realistis |
| B. Model GLB berkerangka | Model dari paket CC0 atau buatan AI, lalu dianimasikan | Lebih detail | Perlu rigging dan penyelarasan waktu serang; file membesar; lisensi harus dicatat |
| C. 2.5D tampak samping | Siluet berlapis seperti referensi arena | Paling mirip gambar siluet | Kamera dan cara bergerak berubah, jadi bukan 3D dari game yang sama |

B bisa menyusul untuk petarung dan bos setelah A lolos uji kecepatan. C tidak disarankan.

## Dua mode tampilan

Pemain bisa berpindah antara Glyph dan 3D kapan saja, karena yang diganti hanya penggambarnya. Progres, musuh, dan waktu tetap berjalan sama.

| ID | Kebutuhan | Prioritas | Lulus bila |
| --- | --- | --- | --- |
| M-1 | Pilihan mode ada di Pengaturan, dari beranda maupun Jeda | P0 | Berlaku tanpa muat ulang halaman |
| M-2 | Tombol T di keyboard untuk berpindah | P1 | Di tengah tarung, HP dan posisi musuh tetap sama |
| M-3 | Mode tersimpan sebagai preferensi view3d, bawaannya Glyph | P0 | Tetap setelah halaman dibuka ulang |
| M-4 | Format simpanan game tidak berubah | P0 | Simpanan v0.24.0 terbuka di kedua mode |
| M-5 | Tanpa WebGL 2, opsi 3D nonaktif dengan alasan tertulis | P0 | Glyph cadangan Canvas 2D tetap jalan |
| M-6 | Saat grafis terputus di 3D, pemain bisa pindah ke Glyph | P1 | Dialog "Grafis terputus" punya pilihan itu |
| M-7 | Mode Lihat (V) jalan di kedua mode | P1 | Zoom dan geser bekerja |
| M-8 | Latar beranda ikut mode: lukisan untuk Glyph, adegan untuk 3D | P2 | Latar berganti saat mode diganti |

P0 wajib untuk rilis, P1 diusahakan ikut, P2 boleh menyusul.

## UI semua layar

Semua layar dirombak dengan satu sistem desain yang dipakai kedua mode. Yang berubah adalah HTML, CSS, dan teks menu di src/main.ts, tanpa framework baru.

| Kelompok | Layar yang termasuk |
| --- | --- |
| Masuk | Beranda, Lihat lembah, Pilih Petarung, konfirmasi "Mulai lagi?" |
| Saat main | HUD, minimap, bar bos, petunjuk tombol, kontrol sentuh, toast, bar Mode Lihat |
| Menu | Jeda, Latihan Gema, Pengaturan, Cara Bermain, Tas Ronin (termasuk boon), Peta, Prasasti |
| Akhir dan gangguan | Benteng Kabut Runtuh, Ronin Gugur, "Ulang checkpoint?", "Ke menu utama?", "Grafis terputus" |

Aturan sistem desain:

- Warna, ukuran huruf, jarak, dan sudut berasal dari variabel CSS di satu tempat. ui.css sekarang belum punya sistem token warna.
- Huruf tetap Cinzel untuk judul dan IBM Plex Mono untuk angka serta label.
- Susunan HUD: HP kiri atas, bar bos bawah tengah, aksi kanan bawah, minimap kanan atas. Posisinya sama di kedua mode.
- Kontrol sentuh minimal 44 px dan teks minimal 12 px, seperti sekarang.
- Kontras teks minimal 4,5:1, fokus keyboard terlihat, dan pengaturan "kurangi gerak" dihormati.
- Bahasa antarmuka tetap Indonesia. Cara Bermain mencantumkan tombol T.

Bagian ini lulus bila tangkapan layar di empat ukuran tidak menunjukkan elemen saling menutupi. Itu termasuk tombol Gema yang kini menutupi "WASD" di 1280×720.

## Mode 3D

Mode 3D menampilkan dunia dan pertarungan yang sama lewat kamera perspektif. Informasi yang terbaca di Glyph harus terbaca juga di 3D.

| ID | Kebutuhan | Prioritas | Lulus bila |
| --- | --- | --- | --- |
| D-1 | Kamera mengikuti petarung, menunduk sekitar 30°, utara di atas layar | P0 | WASD bergerak searah layar seperti sekarang |
| D-2 | Tanah dari height(), dengan jalan, sungai kecil, kolam, rumput, benda, lentera, prasasti, dan benteng | P0 | Letak benda dan tabrakan sama dengan Glyph |
| D-3 | Enam peran di kerangka yang ada: petarung, Gema, roh, Ash Guardian, pemanah, Daimyo | P0 | Tiap peran dikenali dari siluetnya |
| D-4 | Senjata tiga petarung: katana, tongkat, dua tanto | P0 | Panjang senjata sesuai jangkauan di simulasi |
| D-5 | Tanda di tanah dari marks.ts (6 jenis, termasuk peringatan serangan) | P0 | Bentuk dan waktunya sama dengan Glyph |
| D-6 | Efek tebasan, kena, empat elemen, panah, dan guncangan kamera | P0 | Daftar periksa paritas dengan Glyph terpenuhi |
| D-7 | Tokoh roboh memakai ragdoll yang sudah ada | P1 | Tubuh jatuh, tidak langsung hilang |
| D-8 | Suasana senja: kabut, cahaya lentera, percikan bara | P1 | Anda setujui lewat tangkapan layar |
| D-9 | Bloom dan vignette, mati pada kualitas rendah | P1 | Target kecepatan tetap tercapai |
| D-10 | Kamera membingkai bos saat Ash Guardian atau Daimyo aktif | P2 | Bos dan petarung selalu terlihat |

## Arsitektur teknis dan aset

Mode 3D hidup di folder baru src/view3d/ dan dipanggil dengan cara yang sama seperti Scene. game.ts, world.ts, dan skeleton.ts tidak disentuh.

_embedded content: Arsitektur dua mode: 1 simulasi, 2 penggambar_

Perubahan pada kode lama:

- src/main.ts memilih penggambar dari preferensi. Antarmukanya mengikuti yang sudah dipanggil: render, resize, quality, sharpen, addTrauma, mark, dan beberapa properti.
- src/scene.ts kini juga menerjemahkan keadaan game menjadi pose (Motion). Pindahkan bagian itu ke modul bersama tanpa mengubah tampilan Glyph, supaya kedua penggambar bergerak sama.
- Tiap mode punya canvas sendiri, supaya konteks grafisnya tidak bentrok.
- Zoom dan geser Mode Lihat memakai depth dan sinT milik kamera ortografis. Hitungan itu pindah ke masing-masing penggambar.
- src/fx.ts mengandaikan satu skala untuk seluruh layar. Ganti dengan skala per titik, lalu pakai ulang untuk bar HP, tanda "!", dan angka.
- Bayangan, busur tebasan, kabut, dan tanda tanah digambar langsung di 3D.
- view3d cukup ditambahkan di src/preferences.ts; preferensi lama tetap terbaca.

Aset dan dependensi:

- Tidak ada dependensi npm baru. Bloom memakai modul post-processing bawaan paket three 0.180.
- Tahap awal tanpa file model atau tekstur unduhan.
- Bila kelak memakai model, catat lisensinya di assets/LICENSES.md. Aset Kenney berlisensi CC0 tanpa wajib kredit.

## Performa, aksesibilitas, dan pengujian

Kecepatan harus diukur di perangkat sungguhan, karena 105 tes yang ada menguji aturan main, bukan gambar. Angka berikut adalah anggaran usulan.

| Anggaran Mode 3D | Batas |
| --- | --- |
| Kecepatan | ≥ 60 fps di GPU terintegrasi, ≥ 30 fps di ponsel menengah |
| Draw call per frame | ≤ 150 |
| Segitiga per frame | ≤ 200 ribu |
| Lampu berbayangan | 1 (bulan), peta bayangan 1024 px |
| Resolusi | Rasio piksel ≤ 2, turun otomatis sampai 60% seperti sekarang |
| Ukuran dist/ | ≤ 5 MB tanpa file ZIP |

Kualitas rendah mematikan bloom, bayangan, dan rumput rapat.

Cara uji:

- npm run check, npm test, npm run build, dan python3 -I release.py lulus di tiap tahap.
- Tes baru untuk preferensi view3d dan hitungan project() di 3D.
- Uji asap di browser tanpa layar: mulai permainan di kedua mode tanpa error halaman.
- Tangkapan layar kedua mode di 1280×720, 1366×768, 1920×1080, dan 390×844.
- Main sampai tamat di kedua mode sebelum rilis.
- Ukur fps di GPU terintegrasi dan di satu ponsel. GPU diskrit bisa menutupi masalah.

Aksesibilitas: elemen dibedakan lewat nama atau ikon, bukan warna saja. "Kurangi gerak" mematikan guncangan kamera dan partikel berat.

## Skill yang dibutuhkan

Pasang 17 skill dari dua repo berlisensi MIT. Tidak satu pun dari 17 itu memerlukan kunci API.

Paket 1: cloudai-x/threejs-skills punya 5.285 bintang dan diperbarui 19 Oktober 2026. Isinya dokumen saja, tanpa skrip.

| Skill | Dipakai untuk | Tahap |
| --- | --- | --- |
| threejs-fundamentals | Adegan, kamera perspektif, loop gambar | 1, 3 |
| threejs-geometry | Tanah, badan tokoh, rumput instanced | 1, 3, 4 |
| threejs-materials | Bahan toon atau standar | 1, 3, 4 |
| threejs-lighting | Cahaya senja, lentera, bayangan | 1, 3, 5 |
| threejs-textures | Tekstur buatan kode, sprite partikel | 4, 5 |
| threejs-animation | Gerak prosedural dari kerangka | 4 |
| threejs-interaction | Kamera dan Mode Lihat | 3 |
| threejs-shaders | Tanda serangan, efek elemen | 4 |
| threejs-postprocessing | Bloom dan vignette | 5 |
| threejs-performance | Draw call, instancing, pengukuran | 3 sampai 5 |
| threejs-loaders | Memuat model GLB | Opsional |
| threejs-asset-pipeline | Memperkecil model GLB | Opsional |

Skill ke-13, threejs-react-three-fiber, dilewati karena proyek ini tanpa React.

Paket 2: majidmanzarpour/threejs-game-skills punya 3.804 bintang dan diperbarui 10 Desember 2026.

| Skill | Dipakai untuk | Tahap |
| --- | --- | --- |
| threejs-game-ui-designer | HUD, menu, kontrol sentuh | 1, 2 |
| threejs-aaa-graphics-builder | Badan dan dunia dari kode, cahaya | 3, 4, 5 |
| threejs-aaa-vfx-builder | Tebasan, elemen, efek bos | 4, 5 |
| threejs-debug-profiler | Layar kosong, bloom rusak, performa | Semua |
| threejs-qa-release | Uji main, responsif, rilis | 5 |

Tiga skill pembuat model, gambar, dan audio di paket ini butuh kunci API Tripo, Gemini, atau ElevenLabs, jadi dilewati.

Sudah tersedia di akun Claude ini: ponytail, find-skills, superpowers (rencana, TDD, debugging, verifikasi), frontend-design, dan design:accessibility-review. Bila kamera 3D sulit disetel, tambahkan camera-systems (26,5 ribu pemasangan).

Jalankan di folder akar repo. Kedua perintah sudah dicoba di folder kosong dan memasang 12 serta 5 skill.

```sh
npx skills add cloudai-x/threejs-skills -a claude-code -s threejs-fundamentals threejs-geometry threejs-materials threejs-lighting threejs-textures threejs-animation threejs-interaction threejs-shaders threejs-postprocessing threejs-performance threejs-loaders threejs-asset-pipeline -y
```

```sh
npx skills add majidmanzarpour/threejs-game-skills -a claude-code -s threejs-game-ui-designer threejs-aaa-graphics-builder threejs-aaa-vfx-builder threejs-debug-profiler threejs-qa-release -y
```

Skill pihak ketiga adalah instruksi yang akan diikuti agen. Baca SKILL.md-nya sebelum dipakai.

## Tahapan dan kriteria selesai

Kerja dibagi dari Tahap 0 sampai 5, dan tiap tahap berakhir dengan bukti yang Anda periksa sebelum lanjut. Branch kerja baru dibuat dari claude/chapter-i-polish.

| Tahap | Isi | Selesai bila |
| --- | --- | --- |
| 0. Rapikan repo | Perbarui Forsaken-World.html ke v0.24.0, perbaiki tumpang tindih di 1280×720, keluarkan video dari repo, satukan folder milestones, gabungkan ke main | main berisi versi terbaru dan 105 tes lulus |
| 1. Contoh visual | Token desain; mockup Beranda, HUD, dan Jeda; prototipe 3D kecil (satu petak tanah, Ronin, satu roh) | Anda menyetujui mockup dan prototipe |
| 2. UI baru | Semua layar di bagian UI | Tangkapan layar di empat ukuran bersih |
| 3. Dua mode dan dunia 3D | Pisahkan penghitung pose dari scene.ts; M-1 sampai M-7, D-1, D-2 | Bisa berjalan sampai lokasi bos di 3D; Glyph tidak berubah |
| 4. Tokoh dan tarung 3D | D-3 sampai D-7 | Game bisa ditamatkan di 3D |
| 5. Suasana dan rilis | D-8 sampai D-10, M-8, performa, uji ponsel | Semua ukuran berhasil tercapai |

Menghapus video dan menggabungkan ke main menunggu persetujuan Anda. Model GLB dan kamera bebas diputuskan setelah rilis.

## Risiko dan pertanyaan terbuka

Risiko terbesar: hasil 3D dari kode tidak semewah referensi bos yang Anda kirim. Karena itu prototipe kecil disetujui dulu di Tahap 1.

| Risiko | Penanganan |
| --- | --- |
| Tampilan 3D terlalu sederhana | Nilai di prototipe Tahap 1; pakai model GLB bila ditolak |
| Tiap fitur baru harus dikerjakan untuk dua mode | Aturan tetap di simulasi; daftar paritas untuk tiap fitur |
| main.ts (1.224 baris) rusak saat UI dan pengalih mode diubah | Perubahan kecil per commit; uji asap tiap tahap |
| Ponsel lambat | Pakai anggaran performa; ukur sejak Tahap 3 |
| Skill pihak ketiga memuat instruksi yang tidak diinginkan | Baca SKILL.md dulu; jangan beri kunci API |

Pertanyaan untuk Anda. Bila tidak dijawab, jawaban bawaan yang dipakai.

1. Apa lanjutan prompt setelah "sebelum aku"? Bawaan: tidak ada tambahan.
2. Kamera 3D berarah tetap, atau bebas di belakang bahu seperti referensi bos? Bawaan: arah tetap.
3. Tautan GamePill dimaksudkan untuk gaya halaman, atau mutu game 3D-nya? Bawaan: gaya tata letak kartu.
4. Referensi situs game untuk menu dalam game saja, atau juga halaman promosi terpisah? Bawaan: dalam game saja.
5. "Seluruh asset skill three js" berarti paket cloudai-x/threejs-skills? Bawaan: ya.

## Prompt lanjutan siap tempel

Unduh dokumen ini sebagai Markdown, simpan sebagai docs/PRD.md di repo, lalu tempel prompt ini di Claude Code.

Lampirkan juga gambar referensi Anda di Claude Code, supaya agen melihat arah visualnya.

```text
/ponytail
Baca docs/PRD.md. Kerjakan Tahap 0 dan Tahap 1 saja, di branch baru dari claude/chapter-i-polish.
Pasang skill dengan perintah di bagian "Skill yang dibutuhkan" bila belum ada, dan baca SKILL.md-nya.
Pakai superpowers:writing-plans dan tunjukkan rencananya sebelum menulis kode.
Jangan ubah aturan main, angka keseimbangan, atau format simpanan. Tanpa React.
npm run check, npm test, dan npm run build harus lulus.
Tanya saya sebelum menghapus file atau menggabungkan ke main.
Akhiri Tahap 1 dengan tangkapan layar tiga mockup dan prototipe 3D, lalu tunggu persetujuan saya.

```
