import { clamp, height } from "./world";
import {
  P3,
  Role,
  vec,
  scaleOf,
  armed,
  PELVIS,
  CHEST,
  NECK,
  HEAD,
  SHOULDER_L,
  ELBOW_L,
  HAND_L,
  SHOULDER_R,
  ELBOW_R,
  HAND_R,
  HIP_L,
  KNEE_L,
  ANKLE_L,
  HIP_R,
  KNEE_R,
  ANKLE_R,
} from "./skeleton";
export type { Role } from "./skeleton";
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
export type Look = {
  /** World direction the face looks along; defaults to the chest's facing. */
  face?: P3;
  flash?: boolean;
  /** 0..1: share of glyphs left out, so an afterimage reads as see-through. */
  thin?: number;
  /** 0..1: the glyphs scatter into dust that settles on the ground. */
  dissolve?: number;
  /** Brightness of the whole figure; the fallen read darker than the living. */
  dim?: number;
  /** A small flame carried in the off hand. */
  torch?: boolean;
  /** Both hands on the hilt. */
  grip?: boolean;
  /** 0..1 stride weight, for cloth sway. */
  walk?: number;
  side?: number;
  /** Ground velocity: hems, sleeves and the scarf trail behind it. */
  drift?: { x: number; z: number };
};
// Moonlight comes from high behind the left shoulder of the view.
const moon = { x: -0.45, y: 0.62, z: -0.64 };
const { v3, add, sub, mul, dot, cross, norm, mix, len } = vec;
// Unit circles by glyph count: cos a, sin a, cos 9a, sin 9a for each slot.
const circles = new Map<number, Float64Array>();
function circle(num: number) {
  let table = circles.get(num);
  if (!table) {
    table = new Float64Array(num * 4);
    for (let j = 0; j < num; j++) {
      const a = (j * 6.283185) / num;
      table.set(
        [Math.cos(a), Math.sin(a), Math.cos(9 * a), Math.sin(9 * a)],
        j * 4,
      );
    }
    circles.set(num, table);
  }
  return table;
}

/**
 * Draw a figure in glyphs around world-space joints. Every ring is laid
 * across its bone, so the same drawing serves an animated pose and a ragdoll.
 */
export function figure(
  b: GlyphBatch,
  J: P3[],
  blade: P3,
  role: Role,
  t: number,
  look: Look = {},
) {
  const {
    flash = false,
    thin = 0,
    dissolve = 0,
    dim = 1,
    torch = false,
    grip = true,
    walk = 0,
    side = 0,
    drift = { x: 0, z: 0 },
  } = look;
  const dragX = clamp(drift.x, -6, 6),
    dragZ = clamp(drift.z, -6, 6);
  const hero = role === "hero",
    echo = role === "echo",
    boss = role === "guardian",
    s = scaleOf(role);
  const ink = hero ? 0xbed8ea : echo ? 0xff405f : boss ? 0xee6541 : 0x867ea5;
  const edge = hero ? 0xf6ffff : echo ? 0xff9caa : boss ? 0xffdb89 : 0xc4bbee;
  const dark = hero ? 0x4e6895 : echo ? 0xa11433 : boss ? 0x98422d : 0x56476c;
  const accent = hero ? 0x78e4ff : echo ? 0xffede8 : 0xff5951;
  const collapse = clamp(dissolve, 0, 1),
    ash = echo ? 0xd75676 : 0x3a3446;
  const root = J[PELVIS],
    ground = height(root.x, root.z);
  // Body frame from the joints themselves, so it holds for a ragdoll too.
  let right = norm(sub(J[SHOULDER_R], J[SHOULDER_L]));
  const up = norm(sub(J[NECK], J[PELVIS]));
  let fwd = norm(cross(right, up));
  right = norm(cross(up, fwd));
  const upright = clamp(up.y, 0, 1);
  let n = 0;
  function glyph(p: P3, ch: string, c: number, size = 0.113, k = 1) {
    put(p.x, p.y, p.z, ch, c, size, k);
  }
  // Scalars only: this runs for every glyph of every figure, every frame.
  function put(
    x: number,
    y: number,
    z: number,
    ch: string,
    c: number,
    size: number,
    k: number,
  ) {
    let i = n++;
    if (thin && (i * 0.618) % 1 < thin) return;
    if (collapse) {
      let a = i * 2.4,
        r = collapse * (0.28 + 0.96 * Math.sin(i * 43)) * s;
      if (((i * 313) % 499) / 499 < collapse * 0.92) return;
      x += Math.cos(a) * r;
      z += Math.sin(a) * r;
      y =
        y * (1 - collapse) +
        collapse * (ground + 0.08) +
        Math.sin(i * 24) * collapse * (1 - collapse) * 0.45;
      ch = i % 3 ? "o" : ".";
    }
    // Hems stir in the wind; the higher the cloth, the less it moves.
    const above = (y - ground) / s,
      cloth = Math.max(0, 1 - above / 1.15) * upright;
    if (cloth > 0) {
      // Hems sway, and drag behind the way the body moves.
      x +=
        (Math.sin(t * 2.5 - above * 4.5 + side) * (0.018 + walk * 0.035) -
          dragX * 0.022) *
        cloth *
        s;
      z += (Math.sin(t * 2 - above * 5) * 0.025 - dragZ * 0.022) * cloth * s;
    }
    b.add(
      x,
      y,
      z,
      size * s,
      ch,
      flash ? 0xffffff : collapse > 0 ? ash : c,
      k * dim,
    );
  }
  /** Axes across a bone running along `d`, keeping `ref` as the ring's width. */
  function across(d: P3, ref: P3): [P3, P3] {
    let u = sub(ref, mul(d, dot(ref, d)));
    if (len(u) < 1e-4) u = sub(fwd, mul(d, dot(fwd, d)));
    u = norm(u);
    return [u, cross(u, d)];
  }
  function ring(
    C: P3,
    u: P3,
    w: P3,
    rx: number,
    rz: number,
    c: number,
    chars: string,
    num: number,
    size = 0.113,
  ) {
    const table = circle(num),
      bandCos = Math.cos(C.y * 2),
      bandSin = Math.sin(C.y * 2);
    for (let j = 0; j < num; j++) {
      const cs = table[j * 4],
        sn = table[j * 4 + 1];
      const nx = u.x * cs + w.x * sn,
        ny = u.y * cs + w.y * sn,
        nz = u.z * cs + w.z * sn;
      // cos(9a + 2y), expanded so no angle is evaluated per glyph.
      // Key light plus a cold rim where the surface turns toward the moon.
      const rim = Math.max(0, nx * moon.x + ny * moon.y + nz * moon.z);
      const light =
        0.68 -
        0.24 * nx +
        0.19 * nz +
        0.1 * ny +
        0.42 * rim * rim +
        0.12 * (table[j * 4 + 2] * bandCos - table[j * 4 + 3] * bandSin);
      put(
        C.x + (u.x * cs * rx + w.x * sn * rz) * s,
        C.y + (u.y * cs * rx + w.y * sn * rz) * s,
        C.z + (u.z * cs * rx + w.z * sn * rz) * s,
        chars[j % chars.length],
        c,
        size,
        light,
      );
    }
  }
  /** Rings along a bone, the radius easing from one end to the other. */
  function tube(
    A: P3,
    B: P3,
    count: number,
    rx: [number, number],
    rz: [number, number],
    ref: P3,
    color: (f: number) => number,
    chars: string,
    num: number,
    size = 0.113,
    sag = 0,
  ) {
    const d = norm(sub(B, A)),
      [u, w] = across(d, ref);
    for (let i = 0; i < count; i++) {
      const f = count > 1 ? i / (count - 1) : 0;
      let C = mix(A, B, f);
      if (sag) C = add(C, v3(0, -sag * f * f * s, 0));
      ring(
        C,
        u,
        w,
        rx[0] + (rx[1] - rx[0]) * f,
        rz[0] + (rz[1] - rz[0]) * f,
        color(f),
        chars,
        num,
        size,
      );
    }
  }

  // Feet point the way the body faces, flattened onto the ground.
  let foot = v3(fwd.x, 0, fwd.z);
  foot = len(foot) > 0.2 ? norm(foot) : fwd;
  for (const a of [J[ANKLE_L], J[ANKLE_R]]) {
    // A lifted foot rolls onto its toes; a planted one lies flat.
    const lifted = clamp((a.y - ground - 0.08 * s) / (0.12 * s), 0, 1),
      toe = norm(add(foot, v3(0, -0.55 * lifted, 0)));
    tube(
      add(a, mul(toe, -0.07 * s)),
      add(a, mul(toe, 0.17 * s)),
      3,
      [0.08, 0.07],
      [0.07, 0.06],
      v3(0, 1, 0),
      () => dark,
      "HV|",
      9,
    );
  }
  // Hakama: wide trouser legs below the knee, a pleated skirt that follows
  // both thighs above it and parts when the legs spread.
  for (const [k, a] of [
    [J[KNEE_L], J[ANKLE_L]],
    [J[KNEE_R], J[ANKLE_R]],
  ])
    tube(
      k,
      add(a, v3(0, 0.03 * s, 0)),
      7,
      [0.12, 0.14],
      [0.11, 0.13],
      right,
      (f) => (f > 0.9 ? edge : ink),
      "=i===:",
      14,
    );
  const waist = add(J[PELVIS], mul(up, 0.1 * s));
  for (let i = 0; i < 11; i++) {
    const f = i / 10;
    const L =
        f < 0.2
          ? mix(waist, J[HIP_L], f / 0.2)
          : mix(J[HIP_L], J[KNEE_L], (f - 0.2) / 0.8),
      R =
        f < 0.2
          ? mix(waist, J[HIP_R], f / 0.2)
          : mix(J[HIP_R], J[KNEE_R], (f - 0.2) / 0.8);
    const spread = len(sub(R, L)) / s,
      d = norm(add(sub(J[KNEE_L], J[HIP_L]), sub(J[KNEE_R], J[HIP_R]))),
      [u, w] = across(d, len(sub(R, L)) > 1e-3 ? sub(R, L) : right);
    ring(
      mix(L, R, 0.5),
      u,
      w,
      spread / 2 + 0.13 + 0.03 * f,
      0.15 + 0.04 * f,
      i < 2 ? edge : ink,
      "=i===:",
      26,
    );
  }
  // Kimono: an obi at the waist, the body widening into the shoulders. The
  // rings follow a curve through the chest, so a bent back reads as bent.
  const neck = J[NECK],
    top = sub(neck, mul(up, 0.04 * s)),
    bend = sub(mul(J[CHEST], 2), mul(add(waist, top), 0.5));
  let tu = right,
    tw = fwd;
  for (let i = 0; i < 15; i++) {
    const f = i / 14,
      g = 1 - f,
      C = add(add(mul(waist, g * g), mul(bend, 2 * g * f)), mul(top, f * f)),
      tangent = norm(
        add(mul(sub(bend, waist), 2 * g), mul(sub(top, bend), 2 * f)),
      ),
      shoulder = Math.max(0, (f - 0.55) / 0.45);
    [tu, tw] = across(tangent, right);
    const color = i === 1 || i === 4 ? edge : i > 1 && i < 4 ? dark : ink;
    ring(
      C,
      tu,
      tw,
      0.2 + 0.07 * shoulder,
      0.16 + 0.02 * f,
      color,
      i < 5 ? "=i===:" : "x%#=",
      26,
    );
    if (f > 0.5)
      glyph(
        add(C, add(mul(tw, 0.2 * s), mul(tu, (f - 0.78) * 0.5 * s))),
        "/",
        edge,
        0.145,
      );
  }
  ring(neck, tu, tw, 0.17, 0.15, edge, "@", 26, 0.143);
  // Sleeves hang from the arm and belly out toward the cuff.
  for (const [sh, el, hd] of [
    [J[SHOULDER_L], J[ELBOW_L], J[HAND_L]],
    [J[SHOULDER_R], J[ELBOW_R], J[HAND_R]],
  ]) {
    tube(
      sh,
      el,
      6,
      [0.09, 0.11],
      [0.085, 0.1],
      up,
      (f) => (f < 0.1 ? edge : ink),
      "=v#|",
      12,
      0.105,
    );
    tube(
      el,
      hd,
      8,
      [0.11, 0.15],
      [0.1, 0.13],
      up,
      (f) => (f > 0.9 ? edge : ink),
      "=v#|",
      12,
      0.105,
      0.08,
    );
    for (let i = 0; i < 5; i++)
      glyph(
        add(
          hd,
          v3(
            Math.cos(i * 1.3) * 0.04 * s,
            -0.03 * s,
            Math.sin(i * 1.3) * 0.04 * s,
          ),
        ),
        "o",
        edge,
        0.08,
      );
  }
  // Head: a dome over the collar, eyes toward its facing, then hat or horns.
  const hd = norm(sub(J[HEAD], neck)),
    ref = look.face ? cross(hd, look.face) : right,
    [hr, hf] = across(hd, len(ref) > 1e-3 ? ref : right);
  const base = add(neck, mul(hd, 0.03 * s));
  for (let i = 0; i < 10; i++)
    ring(
      add(base, mul(hd, i * 0.044 * s)),
      hr,
      hf,
      0.192 * Math.sqrt(1 - (i / 10) ** 2),
      0.19 * Math.sqrt(1 - (i / 10) ** 2),
      i === 4 ? dark : hero ? 0x324660 : dark,
      "#/M",
      15,
    );
  for (const j of [-1, 1])
    glyph(
      add(
        add(base, mul(hd, 0.19 * s)),
        add(mul(hf, 0.19 * s), mul(hr, 0.075 * j * s)),
      ),
      "=",
      accent,
      0.155,
      1.5,
    );
  if (hero || echo) {
    for (let j = 0; j <= 6; j++)
      ring(
        add(base, mul(hd, (0.262 + 0.045 * j) * s)),
        hr,
        hf,
        0.31 - 0.043 * j,
        0.31 - 0.043 * j,
        j === 0 ? edge : hero ? 0x688fb9 : ink,
        "/^=",
        36 - j * 4,
        0.114,
      );
    // The scarf streams behind and droops toward the ground.
    const anchor = add(neck, mul(hd, 0.12 * s));
    for (let i = 0; i < 25; i++) {
      const f = i / 24;
      for (let fold = -1; fold <= 1; fold++) {
        const x = -0.11 - 0.37 * f - 0.15 * Math.sin(5 * f + t * 3) * f,
          y = -0.25 * f + 0.085 * Math.sin(8 * f - t * 4) + fold * 0.045,
          z = -0.18 - 0.83 * f;
        glyph(
          add(
            anchor,
            // The tail streams against the way the body moves.
            add(
              add(
                mul(right, x * s),
                v3(-dragX * f * f * 0.11 * s, y * s, -dragZ * f * f * 0.11 * s),
              ),
              mul(fwd, z * s),
            ),
          ),
          fold === 1 ? "~" : "=",
          hero ? (fold === 1 ? 0xff9a74 : 0xbe4d44) : edge,
          0.105,
        );
      }
    }
  } else {
    for (const sign of [-1, 1])
      for (let i = 0; i < 10; i++)
        glyph(
          add(
            base,
            add(
              add(
                mul(hr, sign * (0.144 + 0.015 * i) * s),
                mul(hd, (0.2 + i * 0.047) * s),
              ),
              mul(hf, (-0.05 - i * 0.014) * s),
            ),
          ),
          "V",
          edge,
          0.145,
        );
  }
  if (armed(role)) {
    // Katana: wrapped hilt, guard, then a long edge with a slight curve.
    const hand = J[HAND_R],
      bd = norm(blade),
      [bu] = across(bd, up);
    for (let i = 0; i < 6; i++)
      glyph(add(hand, mul(bd, (-0.18 + i * 0.045) * s)), "#", dark, 0.12);
    for (const j of [-1, 0, 1])
      glyph(
        add(hand, add(mul(bd, 0.08 * s), mul(bu, j * 0.05 * s))),
        "=",
        accent,
        0.11,
      );
    for (let i = 0; i < 24; i++) {
      const f = i / 23;
      glyph(
        add(
          hand,
          add(mul(bd, (0.12 + f * 0.95) * s), mul(bu, 0.05 * f * f * s)),
        ),
        "/",
        edge,
        0.127,
      );
    }
    if (grip && hero) {
      // The off hand closes over the hilt.
      for (let i = 0; i < 4; i++)
        glyph(add(J[HAND_L], v3(0, 0.02 * i * s, 0)), "o", edge, 0.08);
    }
  } else {
    // Spirit claws: three hooked strokes from each hand.
    for (const [el, h] of [
      [J[ELBOW_L], J[HAND_L]],
      [J[ELBOW_R], J[HAND_R]],
    ]) {
      const d = norm(sub(h, el)),
        [u] = across(d, right);
      // The claws flex open and shut as the spirit breathes.
      const flex = 0.012 + 0.01 * Math.sin(t * 3.2 + side + el.x);
      for (let c = -1; c <= 1; c++)
        for (let i = 1; i <= 4; i++)
          glyph(
            add(
              h,
              add(
                add(mul(d, i * 0.07 * s), mul(u, c * (0.04 + i * flex) * s)),
                v3(0, -i * i * 0.004 * s, 0),
              ),
            ),
            i === 4 ? "V" : "/",
            edge,
            0.1,
            1.2,
          );
    }
  }
  if (torch) {
    // A teardrop of flame over the off hand: white-gold core, orange body,
    // red tongues flickering at the tip.
    const hand = J[HAND_L];
    for (let i = 0; i < 18; i++) {
      const f = (i % 6) / 5,
        band = Math.floor(i / 6),
        flick = Math.sin(t * 19 + i * 2.1),
        a = i * 2.4 + t * 6,
        r =
          (0.03 + 0.06 * Math.sin(Math.PI * Math.min(1, f + 0.15))) *
          (1 - band * 0.3);
      glyph(
        add(
          hand,
          v3(
            (Math.cos(a) * r + 0.03 * flick * f) * s,
            (0.05 + f * 0.36 + 0.035 * Math.sin(t * 23 + i)) * s,
            Math.sin(a) * r * 0.6 * s,
          ),
        ),
        f < 0.3 ? "*" : f < 0.8 ? "^" : "'",
        band === 2 || f < 0.25 ? 0xfff2c2 : f < 0.65 ? 0xffa13a : 0xff5a28,
        0.15 - f * 0.06,
        1.8,
      );
    }
  }
}
