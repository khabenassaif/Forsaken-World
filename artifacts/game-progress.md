# Game progress — Forsaken World, PRD revisi 2

## Intent and constraints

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

## Decisions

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

## Done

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

## Open

- No GPU device here: frame times are SwiftShader, not evidence of 60 fps.
- UI (1B) is out of scope; the only UI is the controls hint.
- Obsolete Tahap 1 primitive prototype files still in the branch (deleting
  them waits for approval). Meshy and itch.io packs not used.

## Next actions

1. Wait for approval of 1A.
2. If approved: 1B UI pass, then wiring Mode 3D into the game proper.
