import { V, clamp, height, rng } from "./world";
export type GlyphBatch = {
  add: (
    x: number,
    y: number,
    z: number,
    size: number,
    ch: string,
    color: number,
    k?: number,
    wind?: number,
    rot?: number,
  ) => void;
};
export type Role = "hero" | "echo" | "wraith" | "guardian";
export type Pose = {
  walk?: boolean | number;
  flash?: boolean;
  swing?: number;
  roll?: number;
  side?: number;
  lean?: number;
  gait?: number;
  /** 0..1: the glyphs scatter into dust that settles on the ground. */
  dissolve?: number;
  /** 0 standing, 1 lying on its back with the head away from the blow. */
  fall?: number;
  /** Brightness of the whole figure; the fallen read darker than the living. */
  dim?: number;
  /** A small flame carried low in the off hand. */
  torch?: boolean;
};
// Ring samples are local joint cross-sections. Local +z looks towards the target.
export function actor(
  b: GlyphBatch,
  v: V,
  dir: V,
  role: Role,
  t: number,
  pose: Pose = {},
) {
  const {
    walk = false,
    flash = false,
    swing = 0,
    roll = 0,
    side = 0,
    lean = 0,
    gait,
    dissolve = 0,
    fall = 0,
    dim = 1,
    torch = false,
  } = pose;
  const hero = role === "hero",
    echo = role === "echo",
    boss = role === "guardian";
  const F = dir.x || dir.z ? dir : { x: 0, z: 1 },
    s = hero ? 1 : boss ? 1.46 : echo ? 0.88 : 0.84;
  const phase = (gait ?? t * 12) + side * 1.7,
    weight = Number(walk) * (1 - fall),
    step = Math.sin(phase) * weight,
    tilt = Math.sin(Math.PI * roll),
    alive = 1 - fall,
    // Lying on its back: rotate about the heels so the head lands behind.
    tip = fall * 1.47,
    tipCos = Math.cos(tip),
    tipSin = Math.sin(tip);
  const base =
    height(v.x, v.z) +
    0.035 +
    (0.042 * Math.abs(step) + (1 - weight) * 0.018 * Math.sin(t * 3)) * alive +
    fall * 0.2;
  const ink = hero ? 0xbed8ea : echo ? 0xff405f : boss ? 0xee6541 : 0x867ea5;
  const edge = hero ? 0xf6ffff : echo ? 0xff9caa : boss ? 0xffdb89 : 0xc4bbee;
  const dark = hero ? 0x4e6895 : echo ? 0xa11433 : boss ? 0x98422d : 0x56476c;
  const accent = hero ? 0x78e4ff : echo ? 0xffede8 : 0xff5951;
  const collapse = clamp(dissolve, 0, 1),
    ash = echo ? 0xd75676 : 0x3a3446;
  let n = 0;
  function dot(
    x: number,
    y: number,
    z: number,
    ch: string,
    c: number,
    size = 0.113,
    k = 1,
  ) {
    let i = n++;
    if (collapse) {
      let a = i * 2.4,
        r = collapse * (0.28 + 0.96 * Math.sin(i * 43));
      if (((i * 313) % 499) / 499 < collapse * 0.92) return;
      x += Math.cos(a) * r;
      z += Math.sin(a) * r;
      y =
        y * (1 - collapse) +
        collapse * 0.08 +
        Math.sin(i * 24) * collapse * (1 - collapse) * 0.45;
      ch = i % 3 ? "o" : ".";
    }
    const cloth = Math.max(0, 1 - y / 1.15) * alive;
    x += Math.sin(t * 2.5 - y * 4.5 + side) * cloth * (0.018 + weight * 0.035);
    z += Math.sin(t * 2 - y * 5) * cloth * 0.025;
    if (y > 0.9) {
      const twist = swing * 0.35 * Math.min(1, (y - 0.9) / 0.5);
      const rotatedX = x * Math.cos(twist) - z * Math.sin(twist);
      z = x * Math.sin(twist) + z * Math.cos(twist);
      x = rotatedX;
    }
    z += tilt * (y - 0.4) * 0.47 + weight * 0.065 * y;
    x += lean * y;
    if (fall) {
      const lifted = y * tipCos + z * tipSin;
      z = z * tipCos - y * tipSin;
      y = Math.max(0.02, lifted);
    }
    const X = (x * F.z + z * F.x) * s,
      Z = (z * F.z - x * F.x) * s;
    b.add(
      v.x + X,
      base + y * s * (1 - 0.56 * tilt),
      v.z + Z,
      size * s,
      ch,
      flash ? 0xffffff : collapse > 0 ? ash : c,
      k * dim,
    );
  }
  function ring(
    y: number,
    rx: number,
    rz: number,
    ox: number,
    oz: number,
    c: number,
    chars: string,
    num: number,
    sz = 0.113,
  ) {
    for (let j = 0; j < num; j++) {
      let a = (j * 6.283185) / num,
        cs = Math.cos(a),
        sn = Math.sin(a);
      let nx = cs * F.z + sn * F.x,
        nz = sn * F.z - cs * F.x;
      let light = 0.72 - 0.26 * nx + 0.21 * nz + 0.12 * Math.cos(9 * a + y * 2);
      dot(ox + cs * rx, y, oz + sn * rz, chars[j % chars.length], c, sz, light);
    }
  }
  // Separate feet, split lower robe, obi, overlapping collar and wide sleeves.
  for (let sign of [-1, 1]) {
    const stride = step * sign * 0.29;
    for (let j = 0; j < 9; j++)
      ring(
        0.065 + j * 0.05 + 0.12 * Math.max(0, sign * step) * (1 - j / 9),
        0.092,
        j < 2 ? 0.18 : 0.1,
        0.15 * sign,
        stride * (1 - j / 10) + (j < 2 ? 0.06 : 0),
        j < 2 ? dark : ink,
        "HV|",
        9,
      );
  }
  for (let j = 0; j < 31; j++) {
    let y = 0.29 + j * 0.049,
      skirt = Math.max(0, 1 - j / 16),
      shoulder = Math.max(0, (j - 20) / 10);
    let rad = 0.245 + 0.117 * skirt + shoulder * 0.096;
    ring(
      y,
      rad,
      0.188 + 0.104 * skirt,
      Math.sin(phase * 0.5) * skirt * 0.032,
      -skirt * (0.065 + Math.abs(step) * 0.09),
      j == 16 || j == 19 ? edge : j > 16 && j < 19 ? dark : j < 2 ? edge : ink,
      j < 16 ? "=i===:" : "x%#=",
      26,
    );
    if (j > 19) {
      let x = (j - 25) * 0.035;
      dot(x, y, 0.198, "/", edge, 0.145);
    }
  }
  for (let sign of [-1, 1]) {
    let punch = sign === 1 ? swing : 0,
      reach = -sign * step * 0.2 + punch * 0.48;
    for (let j = 0; j < 16; j++) {
      let f = j / 15,
        off = 0.29 + f * (0.146 + Math.abs(step) * 0.07);
      ring(
        1.71 - f * (0.7 - 0.29 * punch),
        0.113 + 0.092 * f,
        0.11 + f * 0.058,
        off * sign,
        f * reach,
        j === 15 || j == 1 ? edge : ink,
        "=v#|",
        13,
        0.105,
      );
    }
  }
  ring(1.77, 0.265, 0.226, 0, 0, edge, "@", 26, 0.143);
  for (let i = 0; i < 10; i++)
    ring(
      1.8 + i * 0.044,
      0.192 * Math.sqrt(1 - (i / 10) ** 2),
      0.19,
      0,
      0,
      i === 4 ? dark : hero ? 0x324660 : dark,
      "#/M",
      15,
    );
  for (let j of [-1, 1]) dot(0.075 * j, 1.992, 0.19, "=", accent, 0.155, 1.5);
  if (hero || echo) {
    for (let j = 0; j <= 6; j++)
      ring(
        2.062 + 0.045 * j,
        0.443 - 0.061 * j,
        0.443 - 0.061 * j,
        0,
        0,
        j === 0 ? edge : hero ? 0x688fb9 : ink,
        "/^=",
        36 - j * 4,
        0.114,
      );
    // A trailing scarf flexes along its length.
    for (let i = 0; i < 25; i++) {
      let f = i / 24;
      for (let fold = -1; fold <= 1; fold++) {
        dot(
          -0.11 - 0.37 * f - 0.15 * Math.sin(5 * f + t * 3) * f,
          1.76 - 0.25 * f + 0.085 * Math.sin(8 * f - t * 4) + fold * 0.045,
          -0.18 - 0.83 * f,
          fold === 1 ? "~" : "=",
          hero ? (fold === 1 ? 0xff9a74 : 0xbe4d44) : edge,
          0.105,
        );
      }
    }
  } else {
    for (let sign of [-1, 1])
      for (let i = 0; i < 10; i++)
        dot(
          sign * (0.144 + 0.015 * i),
          2 + i * 0.047,
          -0.05 - i * 0.014,
          "V",
          edge,
          0.145,
        );
  }
  if (torch) {
    // A teardrop of flame above the off hand: a white-gold core, an orange
    // body and red tongues that flicker at the tip.
    for (let i = 0; i < 18; i++) {
      const f = (i % 6) / 5,
        ring = Math.floor(i / 6),
        flick = Math.sin(t * 19 + i * 2.1),
        a = i * 2.4 + t * 6,
        r =
          (0.03 + 0.06 * Math.sin(Math.PI * Math.min(1, f + 0.15))) *
          (1 - ring * 0.3);
      dot(
        -0.47 + Math.cos(a) * r + 0.03 * flick * f,
        0.97 + f * 0.36 + 0.035 * Math.sin(t * 23 + i),
        0.11 + Math.sin(a) * r * 0.6,
        f < 0.3 ? "*" : f < 0.8 ? "^" : "'",
        ring === 2 || f < 0.25 ? 0xfff2c2 : f < 0.65 ? 0xffa13a : 0xff5a28,
        0.15 - f * 0.06,
        1.8,
      );
    }
  }
  if (hero || echo || boss) {
    for (let i = 0; i < 27; i++) {
      let f = i / 26,
        az = 0.82 + 1.76 * swing;
      dot(
        0.445 + Math.sin(az) * f,
        1.06 + 0.29 * swing + f * (0.05 + 0.42 * swing),
        -0.19 * step + 0.5 * swing + Math.cos(az) * f,
        i < 5 ? "#" : "/",
        i < 5 ? dark : edge,
        0.127,
      );
    }
  }
}
