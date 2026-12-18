# Forsaken World · Telaga Gema

**Tujuan** — Bandingkan mode ASCII dan 3D dari kamera yang sama, pakai empat aura, dan lihat dua bayangan memudar menjadi huruf dalam adegan yang bisa diputar ulang. Pertahankan duel Gerbang Roh dan statusnya saat pemain berpindah lokasi.

1. Uji lebih dulu pemilihan elemen, kurva kamera dan bentuk tepian air dalam `tests/telaga.test.ts` dengan `node --import tsx --test tests/telaga.test.ts`. Tegaskan batas gerak, tampilan tenang dan pengulangan waktu deterministik.
2. Buat `src/view3d/telaga.ts` untuk cekungan air, pantulan dari kamera terbalik, rumpun rumput dan lampu. Di `actors.ts` pasang jangkar caping dan telapak tangan ke kerangka. Gunakan pakaian pucat hanya di telaga.
3. Hubungkan `aura.ts`, `elementFx.ts`, `echoes.ts`, `ascii.ts` dan `showcase.ts`. Pertahankan satu jam simulasi arena serta satu jam pratinjau terpisah. T hanya mengubah cara menggambar. E memutar ulang dua sosok merah dan kamera mendekat, mengikuti rekaman 7 Desember di sekitar detik 5–11. Uji api, petir, es dan cahaya mengikuti rekaman 15 Desember detik 3–15.
4. Sediakan kontrol papan ketik dan layar sentuh dalam `showcase.ts` dan `controls.ts`. Kemas model, tekstur, font dan lisensi dalam HTML lewat `showcase-offline.mjs`.
5. Jalankan `npm run check`, `npm test` dan `npm run build`. Periksa tangkapan desktop dan potret di Chromium WebGL2, perpindahan lokasi, jumlah panggilan gambar dan segitiga, serta HTML luring tanpa permintaan jaringan. Catat batas pengujian di `artifacts/final-evidence.md`.
