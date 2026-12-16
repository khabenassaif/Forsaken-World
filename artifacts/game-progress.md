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
  (visual-scorecard.md read, three anchors viewed), find-skills (installed
  threejs-gltf-loading, 21.7K installs).
- Asset reachability: OpenGameArt and Poly Haven download from the
  workspace; itch.io answers 429, so the Quaternius character packs must be
  downloaded by the user.
- `assets3d/nature/` 20 GLB (2.19 MB), `assets3d/tex/` 15 WebP (3.07 MB).
- Test page `dist/turntable3d.html?m=<model>&a=<degrees>`; renders of the
  torii, the lantern and all 20 nature models.

## Pending (blocked on the user)

- Universal Base Characters [Standard] and Modular Character Outfits Fantasy
  [Standard] from itch.io, into a folder outside git, then folder access.
- Optional: Meshy (plugin installed) for a more Japanese ronin; needs login
  and spends the account's credits, so only with permission.

## Next actions once the characters arrive

1. Inspect the base-character rig against the two animation libraries; map
   Motion states to clips (idle, walk, light, heavy, hit, death; spirit:
   zombie idle, scratch).
2. Ronin: base body + outfit retextured with the glyph-letter cloth, kasa,
   katana; spirit: base body with a spectral material and torn cloth.
3. Turntable both, then build the showcase corner (moon key, rim, lantern
   light, layered fog, embers, bloom on lit things only, vignette, grading),
   two camera framings (about 30° and over the shoulder).
4. Score with the scorecard against the anchors, fix anything below 2,
   capture full 1280×720 stills and a short motion recording, then submit.
