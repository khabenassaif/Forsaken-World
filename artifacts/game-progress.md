# Game progress — Forsaken World, PRD v3

## 19 Desember 2026 · Gerakan Lepas Roh

Tujuan putaran ini adalah mengulang gerak dan lintasan cahaya dalam rekaman
15 Desember di detik 16–18. Tekan J di telaga atau gunakan C untuk melihat
seluruh urutan. T mempertahankan waktu putaran. Masuk ke duel menghentikan
demo dan mengembalikan kendali karakter ke pemain.

- `spiritFlight.ts` memakai posisi persendian saat roh terlepas, satu
  kumpulan partikel, penyebaran di gerbang, serta jalur yang sama pada
  kamera utama dan kamera pantulan. Huruf mengikuti partikel. Setelan
  kurangi gerak mempertahankan isyarat biru dan mematikan lintasan,
  putaran tubuh, riak tambahan, serta gerakan kamera otomatis.
- `tests/spiritFlight.test.ts` memeriksa urutan dan pengulangan, posisi
  asal, arah gerak, pemakaian kembali geometri dan akhir efek. Uji
  komponen browser ada di `scripts/smoke-showcase.py`.
- [Tangkapan hasil](lepas-roh.webp) dan [catatan uji](final-evidence.md#lepas-roh)
  melengkapi bukti visual putaran sebelumnya. Tidak ada perubahan aturan
  pertarungan atau data simpan.

## 18 Desember 2026 · Telaga Gema dan Gerbang Roh

Target putaran ini mengikuti dua rekaman milik pemilik proyek. Dua sosok
merah memudar menjadi huruf, kamera mendekat dan tepi caping tetap terang.
Di tepi air, gerak jubah dan efek di kedua tangan harus tampak juga pada
pantulannya. [Rencana dan pengujian](../docs/superpowers/plans/2026-12-18-telaga-gema.md)
dan [hasil akhir](final-evidence.md#telaga-gema) mencatat batas pekerjaan.

### Jejak panduan

Pencarian `skills find threejs` memakai `find-skills` dari vercel-labs/skills.
Panduan yang ditinjau berasal dari tiga koleksi. Nama dalam tabel memakai
awalan `threejs-` di masing-masing koleksi.

| Sumber | Panduan | Penerapan dan bukti |
| --- | --- | --- |
| majidmanzarpour/threejs-game-skills · def2d5b | game-director, aaa-graphics-builder | Rencana, evaluasi sepuluh kategori, perbandingan dua kamera yang diselaraskan |
| sama | aaa-vfx-builder, gameplay-systems | Efek bilah saat ancang-ancang, benturan dan pemulihan. Kurva kamera E dan jeda duel saat P |
| sama | game-ui-designer | [Antarmuka desktop dan potret](telaga-gema.webp), ikon berlabel, pilihan aktif dan fokus papan ketik |
| sama | qa-release, debug-profiler | Pemeriksaan piksel dan hitungan renderer di laporan, penurunan beban rumput telaga |
| cloudai-x/threejs-skills · 0e18186 | fundamentals, animation, interaction | Satu kerangka dengan dua tampilan, titik acuan tangan dan caping, input sentuh dan kamera |
| sama | loaders, asset-pipeline, materials, textures, lighting | Pemuatan GLB lokal dan kemasan luring, motif kain, batu dan cahaya elemen |
| sama | geometry, shaders, postprocessing, performance | Geometri garis air, pantulan, huruf, gangguan saat Gema bubar dan instancing |
| full-stack-skills/threejs-skills · b5e42f3 | dev-setup, scenes, objects, math, geometries, camera, controls, helpers | Pengelompokan lokasi, pemantulan posisi kamera, uji bentuk tepi air dan tinggi tokoh |
| sama | animation, lights, materials, textures, loaders, renderers, postprocessing | Pencahayaan satu bulan, tekstur bersama, animasi, lapis pantulan, composer dan HTML |
| sama | audio, node-tsl, webxr | Ditinjau untuk kompatibilitas. Proyek ini tetap memakai GLSL WebGL 2 dan kontrol layar biasa |

Panduan React Three Fiber ditinjau untuk menentukan kecocokan dengan proyek
TypeScript ini. Tiga generator berbasis kredit dikecualikan sesuai PRD.
Tidak ada kunci API, biaya aset, atau dependensi runtime baru.

## Tahap 1B (riwayat awal)

Intent: Mode ASCII (A-1 to A-6) in the same Gerbang Roh scene, with a
temporary mode switch, then stop at the gate: 3D and ASCII side by side from
the same camera, plus a slash recording. Same rules as 1A+: no paid-credit
services and no key probe, no primitive figures or trees, no change to game
rules, balance or save format, no React, check/test/build must pass, ask
before deleting files or merging to main.

Done:

- `docs/PRD.md` rewritten from the revised PRD v3 (Mode ASCII, Sand3D, ten
  stages), committed on `claude/tahap-1b-ascii`.
- `src/view3d/ascii.ts`: glyph atlas from IBM Plex Mono (94 printable
  characters), density ramp sorted by ink coverage (10 brightness steps x 8
  variants, `buildRamp` tested in `tests/ascii.test.ts`), the lettering pass
  (world-space triplanar cells of 15 cm, halved under 4.5 m and doubled per
  octave past 9 m; light read from a letter-sized mip level at the cell
  centre), `ViewPass` (Mode 3D: plain draw; Mode ASCII: layer 0 lettered,
  layer 1 drawn smooth on top, depth-tested), grass stroke and leaf-letter
  materials, figure mark for the Ronin's outline.
- Showcase wiring: OVERLAY layer for the spirit, lantern flame, trail,
  motes, falling leaves, grass, far ridges and the new claw mark; lights on
  all layers; darker fog in ASCII; T key, a "3D | ASCII" button (bottom
  right, 44 px), `?mode=ascii`, `__fw.mode()`.
- Claw warning on the ground (A-6), both modes: a 100 degree sector that
  fills while the spirit winds up and fades after the hit at 0.75 s.
- Evidence hooks: `__fw.redraw`, `dolly`, `yaw`, `mask`, `glyphs` (A-1
  probe), `glyphSeed` (control).
- Round 2 (17 Dec, after round 1 scored 2.25): letters per material kind
  (kinds written as alpha; each kind's glyph set picks the same ink per
  step as the full set), fogged letter scatter for the far layer (light
  A-8; ridges lettered again), per-cell level memory with hysteresis
  through a second render target (flicker 4.0/2.4% -> 1.13/0.97% of cells
  per frame). Scorecard 2.35. Prop material names added in `props.ts`;
  haze and mist keep the alpha under them.

Open:

- No GPU device here: SwiftShader timings are relative only.
- A-7, A-9, A-10 (letter particles, cell size by quality, kana accents) are
  later stages; A-8 is only the light version (fogged scatter).
- About 1% of cells still change glyph per frame while the camera moves.
- `dist/` without 3D assets and the ZIP is 5.125 MB, over the 5 MB decimal
  line until the obsolete `prototype3d.js` goes (in the deletion plan).

Next actions:

1. Wait for approval of 1B, and of the deletion and merge plan from Tahap 0.
2. If approved: Tahap 1C (UI mockups v2 with renders from 1A+ and 1B).

## Tahap 1A+ (PRD v3)

Intent: fix the seven problems in the PRD v3 table "Hasil Tahap 1A", one by
one, score with visual-scorecard.md and the v3 automatic-failure table, then
stop for approval. Same rules as before, plus: no paid-credit services (no
threejs-3d/image/audio-generator, no key probe), text at least 14 px on
desktop, main character at least 1/5 of the screen in the main camera,
budgets ≤150 draw calls, ≤300k triangles, one 1024 px shadowed light,
low quality without bloom, shadows and dense grass.

Done:

- Tahap 0: `claude/tahap-1a-plus` branched from the 1A commit and pushed;
  PRD v3 in `docs/PRD.md`; deletion and merge plan written down (waits for
  approval, nothing deleted or merged).
- Fix 1, camera: main is a chase camera behind the Ronin (offset 2.0, 1.85,
  7.2 m, FOV 42); the old main framing is `wide`, used by Mode Lihat (V,
  wheel zoom 0.7-1.8, drag pan). `__fw.heroShare()` measures the Ronin from
  every posed vertex: 37-39% of the screen height in main.
- Fix 2, light: hemisphere 1.0, fill 0.85, rim 1.5 from behind, lighter fog
  and sky, six glowing haze cards between the far tree rows; the moon's
  1024 px shadow box (±9 m) follows the play.
- Fix 3, glow: bloom 0.32/0.25/1.0, HDR guard clamp 4, spirit rim, robe and
  aura emission halved, dimmer trail, spirit light 2.4 + 2 x flash.
- Fix 4, ground: ground shader with moss, leaf litter under the momiji,
  damp soil, worn path centre and dark edges, procedural fallen maple leaves
  (two cell layers, no triangles); 40 pebbles on the path edges, 16 small
  rocks; fewer grass instances to stay in the triangle budget.
- Fix 5, maple: canvas leaf-card texture (46 toothed five-lobed leaves,
  veins, crimson-to-orange gradients), matte Lambert with a little
  translucency, warm per-tree tints.
- Fix 6, HUD: text ≥14 px on desktop, key hints hidden on touch screens,
  foe plate on the right on phones, Mode Lihat tag; no debug text.
- Fix 7, Ronin: fingered hands with tekko, sheathed katana with hilt at the
  left hip, calm Idle_Loop stance; Sword_Idle and the drawn blade when a
  spirit is within 5.5 m or while attacking.
- Motion: the claw lands (Ronin reels, Hit_Chest, no damage); a knocked-down
  spirit gets up with LayToIdle (added to `roh.glb` from UAL 2, CC0); the
  third cut leaves it down while it dissolves. Fixed a blend bug where a clip
  listed twice in a crossfade dropped the figure to its bind pose
  (`tests/actors.test.ts`).
- `?q=low` quality; turntable draws on demand with `?still` and re-poses via
  `__pose(clip, s, deg)` for clip reels.
- Evidence in `artifacts/final-evidence.md`: 10 stills, motion recording
  (live play plus clip reel), new Ronin turntable, metrics, scorecard 1.9 to
  2.35, no automatic failure standing.

Open:

- No GPU device here: SwiftShader frame times are not 60 fps evidence.
- `dist/` without 3D assets is 5.11 MB (4.87 MiB); removing the obsolete
  `prototype3d.js` (in the deletion plan) brings it to 4.58 MB.
- The claw has no telegraph VFX; one enemy type; no touch controls.

Next actions:

1. Wait for approval of 1A+ and of the deletion and merge plan.
2. If approved: Tahap 2 (new HUD), then wiring Mode 3D into the game.

## Tahap 1A (PRD revisi 2, delivered)

### Intent and constraints

- Tahap 1A only: a showcase corner in Mode 3D (Ronin, one spirit, torii,
  ground, lantern) that passes the visual standard (scorecard: every category
  ≥ 2, average ≥ 2.3, no automatic failure) before it is submitted.
- Characters are textured, rigged GLB models. No character or tree from
  Cylinder/Sphere/Box/ConeGeometry. Torii and lantern may be coded with
  bevels, detail and textures.
- Every model is shown turning on a test page before it goes into a scene.
- Stop and give step-by-step instructions for any login or download (itch.io,
  Tripo, Mixamo). Wait for approval after 1A. No rule, balance or save-format
  changes. Ask before deleting files or merging to main.

### Decisions

- Branch `claude/dua-mode-tahap-0-1` (Tahap 0 and the rejected Tahap 1 live
  here; their primitive prototype in `src/view3d/body.ts`, `ground.ts` and
  `prototype.ts` is obsolete and will not be shown; deleting it waits for
  approval).
- Environment style: Quaternius Stylized Nature MegaKit (CC0), the same maker
  as the planned characters, so one style throughout. Red-leaved twisted
  trees and bushes read as momiji.
- Ground and props: Poly Haven CC0 textures. Torii (myojin) and kasuga stone
  lantern coded in `src/view3d/props.ts`.
- Animations: Quaternius Universal Animation Library 1 (46 clips, Rigify
  `DEF-*` bones) and 2 (43 clips, UE-style bones) — sword attacks, block,
  hit, death, roll, walk, and zombie idle/walk/scratch for the spirit.

### Done

- Skills: threejs-game-director (this file), threejs-aaa-graphics-builder
  (visual-scorecard.md, three anchors), threejs-qa-release (canvas metric
  formula reused), find-skills (threejs-gltf-loading).
- Characters without any user download: the UAL mannequins themselves
  (CC0, human proportions, own clips), dressed in code. `src/view3d/garb.ts`
  builds lofted, skinned garments from tables measured on each mannequin:
  kimono body with shoulder yoke, wide sleeves with the hanging pocket,
  pleated hakama skirt and legs, obi and gold cords, the "y" collar with
  the white under-collar, head wrap, kasa (lathe), saya, yurei hair strands
  and the brow paper. Garments merge per material (13-15 draw calls a
  figure). Body parts hidden under cloth are trimmed.
- `src/view3d/actors.ts`: Ronin (UAL 1, indigo denim kimono, herringbone
  hakama, crimson satin obi, katana from OpenGameArt "katana 2", CC0) and
  the yurei (UAL 2 female mannequin, white linen burial robe closed right
  over left, spectral rim, burning dissolve below the knee, additive aura
  shell, calm layer that straightens the zombie clips' hunch).
- `src/view3d/showcase.ts` → `dist/showcase3d.html`: moonlit shrine path
  (terrain, stepping stones, torii, lit ishidoro, momiji, pines, ridges,
  sky with moon and stars, three mist sheets, maple carpet and falling
  leaves, fireflies, lantern embers), HDR guard pass, bloom, grade, three
  cameras (main, hero, duel). Two drivers: a scripted exchange for
  reproducible captures (`?still`, `?demo`) and live play (WASD, Shift,
  J/Space/click; soft lock-on, input buffer, 70 ms hitstop, shake; the
  yurei drifts in, claws, reels, dissolves after three cuts and returns).
- Budgets met in every capture: 110-113 draw calls, 290-296k triangles.
- Evidence: turntables of both figures, 7 stills at 1280x720, a 13 s
  frame-stepped motion recording, canvas metrics, self-score.

### Open

- No GPU device here: frame times are SwiftShader, not evidence of 60 fps.
- UI (1B) is out of scope; the only UI is the controls hint.
- Obsolete Tahap 1 primitive prototype files still in the branch (deleting
  them waits for approval). Meshy and itch.io packs not used.

### Next actions

1. Wait for approval of 1A.
2. If approved: 1B UI pass, then wiring Mode 3D into the game proper.

## 2026-12-18 · Gerbang Roh, environment pass

Scope: the playable showcase on main at 0142571. Keep the shared 3D/ASCII
scene, collisions and simulation. The separate UI mockup stays untouched.
First frame: clipped crossbeam, open horizon in the side view, grass in
isolated tufts, path ending before the gate. Plan: frame the duel, extend
the path, shape the banks and treeline, dress the gate and light the route.
Compare at fixed times, check portrait and low quality, then re-test combat.

- Used Vercel find-skills (`skills find threejs`) and the scene, object,
  camera and lighting guides in full-stack-skills/threejs-skills (b5e42f3).
  The Three.js game director, AAA graphics and QA guides (def2d5b) informed
  scope, composition and the visual checks below.
- Added terrain-fitted paving, one batch of grass with a shared wind shader,
  200 distant cedar silhouettes, lit votives, a shimenawa and a crest.
  Added the vista camera and reframed the chase view in portrait.
- Verified the build and offline demo. Kept gameplay, saves and the main
  branch intact. Device GPU measurements and visual approval remain open.

### Mode ASCII and contact effects

- Applied threejs-shaders from cloudai-x/threejs-skills (0e18186) to the
  existing r180 WebGL2 pipeline. Reviewed the animation with the VFX guide
  from threejs-game-skills. The preview keeps the existing HDR composer.
- A-7 uses a single particle batch for glyphs that follow the same world
  positions as 3D sparks, embers and falling leaves. A-8 groups distant
  letters vertically. A-9 adjusts cell size on small screens and low quality.
- The edge of the blade draws twin filaments. Contact scatters blue and
  amber sparks. The claw sector has three curved marks and a moving edge.
  Reduced motion suppresses the burst, camera shake and falling leaves.
