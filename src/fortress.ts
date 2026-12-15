// The Fortress in the Mist, in glyphs: the bridge, the frosted ground, the
// stone-and-plaster walls, torches, banners, pines, the gates and the keep.
// Chunks call these while they are built; the seal and the arrows are drawn
// every frame.
import type { GlyphBatch } from "./actors";
import {
  V,
  height,
  objects,
  onBridge,
  moat,
  walkable,
  road,
  inCourt,
  bridge,
  keep,
} from "./world";

type Pick = (s: string) => string;

/** One cell of ground north of the valley. */
export function northGround(
  b: GlyphBatch,
  x: number,
  y: number,
  z: number,
  pitch: number,
  r: () => number,
  pick: Pick,
  low: boolean,
) {
  if (onBridge(x, z)) {
    // Planks across the water, a post and rail along each edge.
    const edge = Math.abs(x) > bridge.half - 0.16,
      seam = Math.abs((z * 2) % 1) < 0.12;
    b.add(
      x,
      0.32,
      z,
      pitch * 1.8,
      edge ? "#" : seam ? "-" : "=",
      edge ? 0x5a4030 : 0x7a5a3e,
      0.62 + 0.25 * r(),
    );
    if (edge && Math.abs((z * 1.1) % 1) < pitch * 1.2)
      for (let h = 0.4; h < 1.05; h += 0.13)
        b.add(x, h, z, 0.22, "|", 0x6a4a36, 0.85);
    if (edge && r() < 0.5) b.add(x, 0.95, z, 0.2, "=", 0x8a6a4a, 0.8);
    return;
  }
  if (moat(x, z)) {
    b.add(
      x,
      y - 0.12,
      z,
      pitch * 1.4,
      r() < 0.012 ? "'" : pick("~~-. "),
      r() < 0.012 ? 0x9ec0cf : 0x0f2228,
      0.45 + 0.3 * r(),
    );
    return;
  }
  if (!walkable(x, z)) {
    // Rock beyond the walls, dusted with snow.
    const snow = r() < 0.05;
    b.add(
      x,
      y + 0.02,
      z,
      pitch * 1.9,
      snow ? "." : pick("%#:.,"),
      snow ? 0xb8c8d2 : 0x2c3238,
      0.45 + 0.3 * r(),
    );
    return;
  }
  if (inCourt(x, z) && z < -42.9) {
    // Flagstones in the courtyard, laid in a grid.
    const seam =
      Math.abs((x * 0.9) % 1) < 0.09 || Math.abs((z * 0.9) % 1) < 0.09;
    b.add(
      x,
      y + 0.03,
      z,
      pitch * 1.5,
      seam ? "-" : pick("=#=-"),
      seam ? 0x34363c : 0x70747e,
      0.72 + 0.25 * r(),
    );
    return;
  }
  const trail = road(x, z) < 1.25 + 0.25 * Math.cos(x * 2.1 + z) + r() * 0.2;
  if (trail) {
    b.add(
      x,
      y + 0.02,
      z,
      pitch * 1.6,
      pick("#=o:-#"),
      0x6c7080,
      0.65 + 0.3 * r(),
    );
    return;
  }
  // Frozen ground: dark, with frost that catches the moon, and here and
  // there a pale tuft of winter grass.
  const frost = r() < 0.06;
  b.add(
    x,
    y,
    z,
    pitch * 2,
    frost ? "'" : pick("-=:-.,"),
    frost ? 0xcfe2ea : 0x46565a,
    frost ? 0.95 : 0.6 + 0.25 * r(),
  );
  // Now and then a low, dull tuft of dead winter grass.
  if (r() < (low ? 0.02 : 0.04)) {
    const tall = 0.14 + 0.16 * r(),
      lean = (r() - 0.5) * 0.8;
    b.add(
      x,
      y + tall * 0.5,
      z,
      tall * 0.7,
      pick("|/\\"),
      0x5c6a66,
      0.7,
      tall * 0.4,
      lean,
    );
  }
}

/** Walls along x and walls along z are told apart by their neighbours. */
const alongX = (o: V) =>
  objects.some(
    (w) =>
      w !== o &&
      w.type === "wall" &&
      Math.abs(w.z - o.z) < 0.01 &&
      Math.abs(w.x - o.x) < 1,
  );

/**
 * A fortress prop, if `o` is one: a wall block, a torch, a banner or a
 * pine. Returns false for anything else.
 */
export function fortProp(
  b: GlyphBatch,
  o: V & { type: string; s: number },
  r: () => number,
  pick: Pick,
  low: boolean,
) {
  const { x, z, s, type } = o,
    y = height(x, z),
    at = (
      dx: number,
      dy: number,
      dz: number,
      ch: string,
      c: number,
      k = 1,
      size = 0.26,
      wind = -1,
    ) => b.add(x + dx, y + dy, z + dz, size, ch, c, k, wind);
  if (type === "wall") {
    // Ishigaki below, white plaster with loopholes above, a tiled coping.
    const ax = alongX(o),
      half = 0.42,
      deep = 0.36,
      step = low ? 0.2 : 0.14;
    const face = (u: number, v: number) =>
      (ax ? [u, v] : [v, u]) as [number, number];
    for (let h = 0; h < 2.05; h += step) {
      const stone = h < 0.95,
        tile = h > 1.75;
      for (let u = -half; u <= half; u += step)
        for (const v of [-deep, deep]) {
          const [dx, dz] = face(u, v),
            slit =
              !stone &&
              !tile &&
              h > 1.3 &&
              h < 1.3 + step &&
              Math.abs(u) < 0.08 &&
              v > 0;
          at(
            dx,
            h,
            dz,
            tile ? "^" : slit ? "o" : stone ? pick("#%#&") : "=",
            tile ? 0x3a4252 : slit ? 0x1c1e24 : stone ? 0x7c8088 : 0xb4ae9f,
            tile ? 0.9 : stone ? 0.5 + 0.28 * r() : 0.5 + 0.06 * v,
            0.27,
          );
        }
      if (h > 1.75)
        for (let v = -deep; v <= deep; v += step) {
          const [dx, dz] = face(0, v);
          at(dx, h + 0.06, dz, "=", 0x4a5262, 0.95, 0.27);
        }
    }
    return true;
  }
  if (type === "gatepost") {
    // A squared timber post shod in iron, carrying the gate's beam.
    for (let h = 0; h < 3.1; h += 0.13)
      for (const t of [-1, 0, 1])
        at(
          t * 0.11,
          h,
          0,
          h < 0.5 ? "#" : "|",
          h < 0.5 ? 0x4a4c52 : 0x5c3a2e,
          1 - 0.15 * t,
          0.3,
        );
    return true;
  }
  if (type === "torch") {
    // An iron basket on a post; the fire itself lights the stone around.
    for (let h = 0; h < 1.9; h += 0.14) at(0, h, 0, "|", 0x5a4232, 0.85, 0.3);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      at(Math.cos(a) * 0.14, 1.95, Math.sin(a) * 0.14, "#", 0x3a3a40, 0.8, 0.2);
    }
    for (let i = 0; i < 12; i++) {
      const f = i / 11;
      at(
        (r() - 0.5) * 0.2 * (1 - f),
        2.05 + f * 0.55,
        (r() - 0.5) * 0.2 * (1 - f),
        f < 0.4 ? "*" : "^",
        f < 0.3 ? 0xfff2c2 : f < 0.7 ? 0xffa13a : 0xff5a28,
        1.6,
        0.22 - f * 0.08,
        0.2,
      );
    }
    return true;
  }
  if (type === "banner") {
    // A nobori: a tall pole and a long red cloth with a pale crest.
    for (let h = 0; h < 3.4; h += 0.14) at(0, h, 0, "|", 0x4a3a30, 0.9, 0.24);
    for (let h = 1.3; h < 3.2; h += 0.12)
      for (let u = 0.08; u < 0.6; u += 0.11) {
        const crest = Math.hypot(u - 0.34, h - 2.5) < 0.16;
        at(
          u,
          h,
          0.02,
          crest ? "o" : "#",
          crest ? 0xe8d8b0 : 0xb03a32,
          crest ? 1.1 : 0.75 + 0.15 * Math.sin(h * 7),
          0.24,
          0.25 + 0.4 * u,
        );
      }
    return true;
  }
  if (type === "pine") {
    // A dark conical pine in tiers, frost on the upper edges.
    for (let h = 0; h < 1.1 * s; h += 0.16)
      at(0, h, 0, pick("||/"), 0x5a4434, 0.85, 0.32);
    const tiers = 4;
    for (let t = 0; t < tiers; t++) {
      const base = (0.9 + t * 0.78) * s,
        R = (1.25 - t * 0.27) * s,
        n = low ? 14 : 26;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + t * 0.4,
          d = R * (0.45 + 0.55 * r()),
          lift = (1 - d / R) * 0.55 * s;
        at(
          Math.cos(a) * d,
          base + lift,
          Math.sin(a) * d,
          d > R * 0.8 ? (Math.cos(a) > 0 ? "\\" : "/") : "^",
          d > R * 0.82 && Math.sin(a) < 0
            ? 0xcfe0e0
            : d > R * 0.6
              ? 0x4f8a72
              : 0x24493e,
          0.75 + 0.3 * r(),
          0.3,
          0.12,
        );
      }
    }
    at(0, (0.9 + tiers * 0.78) * s, 0, "^", 0xdfeeee, 1, 0.3);
    return true;
  }
  return false;
}

/** A roofed gate over the road through a wall: a beam on two posts, tiles above. */
export function fortGate(b: GlyphBatch, g: V, low: boolean) {
  const y = height(g.x, g.z),
    step = low ? 0.16 : 0.1;
  for (let X = -2.6; X <= 2.6; X += 0.12)
    for (const h of [2.9, 3.06])
      b.add(g.x + X, y + h, g.z, 0.28, "=", 0x5a3a30, 0.9, -1);
  for (let X = -3.4; X <= 3.4; X += step)
    for (let Z = -0.9; Z <= 0.9; Z += step) {
      const eave = Math.abs(Z) > 0.8;
      b.add(
        g.x + X,
        y + 4 - 0.55 * Math.abs(Z) + 0.012 * X * X,
        g.z + Z,
        0.24,
        eave ? "=" : Math.round(X * 10) % 3 ? "/" : "#",
        eave ? 0x6a7080 : 0x3a4252,
        eave ? 0.9 : 0.7,
        -1,
      );
    }
  for (let X = -3.4; X <= 3.4; X += 0.12)
    b.add(g.x + X, y + 4.05, g.z, 0.26, "#", 0x5a6272, 1, -1);
}

/**
 * The keep behind the courtyard: a stone base and three tiers of white
 * walls under dark tile roofs, gold fish at the ridge. Only its front and
 * roofs are drawn; the camera never sees its back.
 */
export function keepHall(b: GlyphBatch, low: boolean) {
  const { x: cx, z: cz } = keep,
    base = height(cx, cz),
    step = low ? 0.2 : 0.13,
    at = (X: number, Y: number, Z: number, ch: string, c: number, k = 1) =>
      b.add(cx + X, base + Y, cz + Z, 0.27, ch, c, k, -1);
  // Ishigaki: a battered stone base, wider at the foot.
  for (let Y = 0; Y < 2.4; Y += step) {
    const w = 5.6 - Y * 0.25;
    for (let X = -w; X <= w; X += step)
      at(
        X,
        Y,
        2.6 - Y * 0.2,
        Math.round(X * 7 + Y * 5) % 2 ? "#" : "%",
        0x6c7078,
        0.5 + 0.2 * Math.sin(X * 3 + Y * 5),
      );
  }
  const tiers = [
    { w: 4.6, from: 2.4, to: 4.1, roof: 1.1 },
    { w: 3.4, from: 4.9, to: 6.2, roof: 0.95 },
    { w: 2.3, from: 7.0, to: 8.0, roof: 0.85 },
  ];
  for (const [n, t] of tiers.entries()) {
    const front = 2.2 - n * 0.6;
    // White plaster, dark timbers at the corners, a row of windows.
    for (let Y = t.from; Y < t.to; Y += step)
      for (let X = -t.w; X <= t.w; X += step) {
        const corner = Math.abs(X) > t.w - 0.2,
          window =
            Y > t.from + 0.45 &&
            Y < t.from + 0.85 &&
            Math.abs((X * 0.8) % 1) < 0.3;
        at(
          X,
          Y,
          front,
          corner ? "|" : window ? "#" : "=",
          corner
            ? 0x3a2a24
            : window
              ? n === 0
                ? 0xffb35c
                : 0x2a2c34
              : 0xd6d1c4,
          corner ? 0.8 : window ? (n === 0 ? 1.2 : 0.8) : 0.72,
        );
      }
    // The roof: a slope out over the wall, its eaves turned up at the ends.
    const rw = t.w + t.roof;
    for (let Y = 0; Y <= 0.8; Y += step * 0.8)
      for (let X = -rw; X <= rw; X += step) {
        const out = 0.8 - Y,
          lift = 0.25 * Math.pow(Math.abs(X) / rw, 4);
        at(
          X * (1 - Y * 0.12),
          t.to + Y + lift,
          front + out * 1.1,
          Y < 0.1 ? "=" : Math.round(X * 8) % 3 ? "/" : "#",
          Y < 0.1 ? 0x6a7080 : 0x353c4a,
          Y < 0.1 ? 0.95 : 0.72,
        );
      }
  }
  // Golden shachihoko at the two ends of the top ridge.
  for (const sign of [-1, 1])
    for (let i = 0; i < 6; i++)
      at(
        sign * (2.6 - i * 0.04),
        8.9 + i * 0.09,
        0.4,
        i > 3 ? "^" : "#",
        0xffd36a,
        1.5,
      );
}

/** The seal across the north bridge: a curtain of red runes that hums. */
export function sealWall(b: GlyphBatch, time: number) {
  const z = bridge.z1 - 0.35;
  for (let x = -bridge.half - 0.2; x <= bridge.half + 0.2; x += 0.16)
    for (let h = 0.1; h < 2.8; h += 0.17) {
      const wave = Math.sin(x * 3.1 + h * 2.3 - time * 3.2),
        rune = Math.abs(Math.sin(x * 7.7 + h * 5.3)) > 0.93;
      b.add(
        x + 0.03 * Math.sin(time * 5 + h * 4),
        h,
        z,
        rune ? 0.22 : 0.15,
        rune ? "*" : wave > 0 ? "|" : ":",
        rune ? 0xffd08a : 0xff4a3a,
        (rune ? 1.6 : 0.55 + 0.45 * wave) * (h < 2.2 ? 1 : (2.8 - h) / 0.6),
      );
    }
}

/** An arrow in flight: a short streak with a bright head and a soft trail. */
export function arrowGlyphs(
  b: GlyphBatch,
  a: V & { dir: V; ash: boolean },
  time: number,
) {
  const y = height(a.x, a.z) + 1.25,
    head = a.ash ? 0xffd08a : 0x9dffd0,
    shaft = a.ash ? 0xff6a3a : 0xd9f5e8;
  for (let i = 0; i < 8; i++) {
    const f = i / 7;
    b.add(
      a.x - a.dir.x * f * 0.75,
      y,
      a.z - a.dir.z * f * 0.75,
      i === 0 ? 0.2 : 0.13,
      i === 0 ? "*" : ".",
      i === 0 ? head : shaft,
      (i === 0 ? 1.8 : 1.3) * (1 - f * 0.6),
    );
  }
  if (a.ash)
    for (let i = 0; i < 4; i++) {
      const k = (time * 3 + i / 4) % 1;
      b.add(
        a.x - a.dir.x * (0.8 + k * 0.9),
        y + 0.12 * Math.sin(i * 2.4 + time * 9),
        a.z - a.dir.z * (0.8 + k * 0.9),
        0.12,
        "'",
        0xff5a28,
        1.4 * (1 - k),
      );
    }
}
