# 3D assets (Mode 3D)

Every file in `assets3d/` is CC0 1.0 (public domain). Nothing here needs a
credit line, but the origin is recorded so the provenance stays clear.

| Folder | Source | License | What was done |
| --- | --- | --- | --- |
| `assets3d/nature/` | Quaternius, Stylized Nature MegaKit (Standard), via https://opengameart.org/content/stylized-nature-megakit | CC0 1.0 (`Quaternius-CC0.txt`) | 20 models chosen; glTF to GLB with `@gltf-transform/cli optimize --compress meshopt --texture-compress webp --texture-size 1024` |
| `assets3d/tex/` | Poly Haven: forest_ground_04, mossy_rock, grey_stone_path, lacquered_cherry_wood, japanese_stone_wall (https://polyhaven.com) | CC0 1.0 | 1k diffuse, OpenGL normal and roughness maps, saved as WebP quality 82 |
| `assets3d/tex/` (cloth) | Poly Haven: denim_fabric, poly_wool_herringbone, rough_linen, tatami_mat, crepe_satin | CC0 1.0 | 1k maps resized to 512 px, WebP quality 82 |
| `assets3d/chars/ronin.glb` | Quaternius, Universal Animation Library (Standard), via OpenGameArt | CC0 1.0 | male mannequin and 8 clips (Idle_Loop, Sword_Idle, Walk_Loop, Jog_Fwd_Loop, Sword_Attack, Hit_Chest, Death01, Roll); other clips pruned, meshopt |
| `assets3d/chars/roh.glb` | Quaternius, Universal Animation Library 2 (Standard) | CC0 1.0 | clips only (Zombie_Idle_Loop, Zombie_Scratch, Zombie_Walk_Fwd_Loop, Hit_Knockback, LayToIdle); meshes removed, deduplicated, resampled, meshopt |
| `assets3d/chars/yurei.glb` | Quaternius, Universal Animation Library 2, female mannequin | CC0 1.0 | mesh and skeleton only, meshopt |
| `assets3d/chars/katana.glb`, `katana_*.webp` | "katana 2" by Colorado Stark, https://opengameart.org/content/katana-2 ("No copyright. I am releasing this into the public domain.") | CC0 1.0 | FBX to GLB through three.js (FBXLoader, GLTFExporter), meshopt; PBR maps resized to 512 px WebP |

Eleven nature models (grass, path stones, pines, twisted and dead trees)
were simplified with meshoptimizer (`@gltf-transform/functions` simplify)
to keep the showcase under 300k triangles. The clothes, kasa, saya, hair
and the yurei's brow paper are modelled in code (`src/view3d/garb.ts`,
`src/view3d/actors.ts`) on the mannequins and skinned to their skeletons.

Evaluated and not shipped (kept outside git): a CC-BY low-poly samurai and
the Quaternius Ultimate Animated Character Pack (both chibi proportions).


The torii and stone lantern are modelled in code (`src/view3d/props.ts`) with
the Poly Haven textures above.
