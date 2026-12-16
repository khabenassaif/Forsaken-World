import * as T from "three";
import type { Textures } from "./props";

/** Poly Haven maps from assets3d/tex/, cached by name and repeat. */
export function textures(loader: T.TextureLoader): Textures {
  const cache = new Map<string, T.Texture>();
  const one = (file: string, colour: boolean, repeat: [number, number]) => {
    const key = file + repeat.join("x");
    let t = cache.get(key);
    if (!t) {
      t = loader.load(`assets3d/tex/${file}.webp`);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(...repeat);
      t.anisotropy = 8;
      if (colour) t.colorSpace = T.SRGBColorSpace;
      cache.set(key, t);
    }
    return t;
  };
  return (n, repeat = [1, 1]) => ({
    map: one(`${n}_diff`, true, repeat),
    normalMap: one(`${n}_nor`, false, repeat),
    roughnessMap: one(`${n}_rough`, false, repeat),
  });
}
