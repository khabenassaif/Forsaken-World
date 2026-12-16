# 3D assets (Mode 3D)

Every file in `assets3d/` is CC0 1.0 (public domain). Nothing here needs a
credit line, but the origin is recorded so the provenance stays clear.

| Folder | Source | License | What was done |
| --- | --- | --- | --- |
| `assets3d/nature/` | Quaternius, Stylized Nature MegaKit (Standard), via https://opengameart.org/content/stylized-nature-megakit | CC0 1.0 (`Quaternius-CC0.txt`) | 20 models chosen; glTF to GLB with `@gltf-transform/cli optimize --compress meshopt --texture-compress webp --texture-size 1024` |
| `assets3d/tex/` | Poly Haven: forest_ground_04, mossy_rock, grey_stone_path, lacquered_cherry_wood, japanese_stone_wall (https://polyhaven.com) | CC0 1.0 | 1k diffuse, OpenGL normal and roughness maps, saved as WebP quality 82 |

Downloaded but not shipped (kept outside git): Quaternius Universal Animation
Library 1 and 2 (Standard) from OpenGameArt, CC0, for the character clips.
The torii and stone lantern are modelled in code (`src/view3d/props.ts`) with
the Poly Haven textures above.
