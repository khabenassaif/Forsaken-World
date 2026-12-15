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
import { aura as cloak, type Aura } from "./aura";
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
  /** Which fighter a hero or an echo is: it sets the gear and the weapon. */
  kind?: "ronin" | "biksu" | "kunoichi";
  /** How far an archer has drawn its string, 0..1. */
  draw?: number;
  /** An element or spirit around the figure, and how strongly. */
  aura?: Aura;
  auraK?: number;
  low?: boolean;
  /** The camera is close in: draw the finest cloth. */
  near?: boolean;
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
// The robed ronin of the reference has long legs under a short body: his
// drawing stretches the legs more than the trunk (the skeleton is unchanged).
const LEGS = 1.4,
  TRUNK = 1.06;
/** How much higher the robed ronin's head is drawn than his skeleton's. */
export const TALL = (0.9 * LEGS + 1.02 * TRUNK) / 1.92;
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
    lord = role === "daimyo",
    bow = role === "archer",
    kind = look.kind ?? "ronin",
    monk = (hero || echo) && kind === "biksu",
    shinobi = (hero || echo) && kind === "kunoichi",
    // The ronin wears a long robe to the ankles under a wide kasa.
    robed = (hero || echo) && kind === "ronin",
    s = scaleOf(role);
  // Each figure's ink, highlight, shadow and eye colour. The monk wears
  // saffron, the kunoichi indigo; echoes stay red whoever cast them.
  const [ink, edge, dark, accent] = echo
    ? [0xff405f, 0xff9caa, 0xa11433, 0xffede8]
    : monk
      ? [0xe0a95c, 0xfff1d2, 0x8a5230, 0xffd98a]
      : shinobi
        ? [0x7e6cb8, 0xeee6ff, 0x30284f, 0xff7ab8]
        : hero
          ? // The ronin of the reference: white glyph-cloth over black.
            [0xeceef0, 0xffffff, 0x0d0e11, 0x9fd8ff]
          : boss
            ? [0xee6541, 0xffdb89, 0x98422d, 0xff5951]
            : lord
              ? [0x8a2f36, 0xffcf6a, 0x2c1519, 0xff3b30]
              : bow
                ? [0x6f9c8e, 0xc9f2e0, 0x34524a, 0x9dffd0]
                : [0x867ea5, 0xc4bbee, 0x56476c, 0xff5951];
  // The ronin of the reference stands tall and narrow: his drawing is
  // stretched upward from the ground, the legs most (hits are unchanged).
  if (robed) {
    const floor = height(J[PELVIS].x, J[PELVIS].z),
      hip = J[PELVIS].y - floor;
    J = J.map((p) => {
      const y = p.y - floor;
      return {
        x: p.x,
        y: floor + (y < hip ? y * LEGS : hip * LEGS + (y - hip) * TRUNK),
        z: p.z,
      };
    });
  }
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
    gain = 1,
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
        light * gain,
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
      add(a, mul(toe, (robed ? 0.2 : 0.17) * s)),
      robed ? 4 : 3,
      robed ? [0.095, 0.08] : [0.08, 0.07],
      robed ? [0.085, 0.07] : [0.07, 0.06],
      v3(0, 1, 0),
      () => (robed ? ink : dark),
      robed ? "8B8o" : "HV|",
      9,
    );
  }
  /**
   * Robe cloth: a black ring, and on every other row a ring of white
   * letters just outside it, so the cloth reads as rows of white glyphs on
   * black, as in the reference.
   */
  function cloth(
    C: P3,
    u: P3,
    w: P3,
    rx: number,
    rz: number,
    row: number,
    num = 26,
    // Upper body: packed letters. Skirt: mostly dashes, as on the reference.
    letters = false,
  ) {
    ring(C, u, w, rx, rz, dark, "@#@M", num, 0.122);
    // Up close every ring carries a white row over the black, so the cloth
    // reads about half white like the reference, with thin black lines
    // between rows. At play distance every other ring does, for half the cost.
    if (!look.near && row % 2) return;
    const text = letters || row % 4 === 0;
    ring(
      C,
      u,
      w,
      rx + 0.016,
      rz + 0.016,
      ink,
      text ? (row % 2 ? "NZNSBN" : "ZNBNSZ") : "=-=-",
      num,
      text ? 0.085 : 0.075,
      // Dimmer than before so packed rows stay letters, not a white glare.
      text ? 1.05 : 1.15,
    );
  }
  const waist = add(J[PELVIS], mul(up, 0.1 * s));
  if (robed) {
    // The robe falls from the waist to the ankles. Each ring sits between the
    // two legs at that height and widens to cover both, so a stride swings
    // the hem instead of splitting it.
    const leg = (H: P3, K: P3, A: P3, f: number) =>
      f < 0.12
        ? mix(waist, H, f / 0.12)
        : f < 0.52
          ? mix(H, K, (f - 0.12) / 0.4)
          : mix(K, add(A, v3(0, 0.14 * s, 0)), (f - 0.52) / 0.48);
    const rows = 24;
    for (let i = 0; i < rows; i++) {
      const f = i / (rows - 1),
        L = leg(J[HIP_L], J[KNEE_L], J[ANKLE_L], f),
        R = leg(J[HIP_R], J[KNEE_R], J[ANKLE_R], f),
        gap = sub(R, L),
        down = norm(sub(mix(J[ANKLE_L], J[ANKLE_R], 0.5), waist)),
        [u, w] = across(down, len(gap) > 1e-3 ? gap : right);
      cloth(
        mix(L, R, 0.5),
        u,
        w,
        // The skirt flares toward the hem like a long coat.
        len(gap) / s / 2 + 0.1 + 0.03 * f + 0.09 * f * f,
        0.1 + 0.03 * f + 0.07 * f * f,
        i,
        22,
      );
    }
  } else {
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
    // The ronin's obi is tied with a gold cord, as in the reference.
    const cord = hero && kind === "ronin" && i === 4,
      color = cord
        ? 0xffd36a
        : i === 1 || i === 4
          ? edge
          : i > 1 && i < 4
            ? dark
            : ink;
    if (robed && !cord) {
      // Narrow shoulders and the same white-on-black rows as the robe.
      cloth(
        C,
        tu,
        tw,
        0.14 + 0.045 * shoulder,
        0.115 + 0.02 * f,
        i + 1,
        22,
        true,
      );
      // The collar: two pale lapels cross at the belt and part toward the
      // neck, as on the reference robe.
      if (i > 4)
        for (const side of [-1, 1])
          glyph(
            add(
              C,
              add(
                mul(tw, (0.125 + 0.02 * f) * s),
                mul(tu, side * (0.015 + 0.11 * ((i - 4) / 10)) * s),
              ),
            ),
            side < 0 ? "\\" : "/",
            edge,
            0.1,
            1.3,
          );
    } else
      ring(
        C,
        tu,
        tw,
        robed ? 0.18 : 0.2 + 0.07 * shoulder,
        robed ? 0.15 : 0.16 + 0.02 * f,
        color,
        cord ? "~-~=" : i < 5 ? "=i===:" : "x%#=",
        26,
      );
    if (cord)
      // The knot hangs at the front and sways with the step.
      for (let k = 1; k <= 6; k++)
        glyph(
          add(
            C,
            add(
              mul(tw, 0.17 * s),
              v3(Math.sin(t * 3 + k) * 0.012 * k * s, -0.055 * k * s, 0),
            ),
          ),
          k % 2 ? "~" : "|",
          0xffd36a,
          0.1,
          1.2,
        );
    if (f > 0.5 && !robed)
      glyph(
        add(C, add(mul(tw, 0.2 * s), mul(tu, (f - 0.78) * 0.5 * s))),
        "/",
        edge,
        0.145,
      );
  }
  ring(neck, tu, tw, 0.17, 0.15, robed ? dark : edge, "@", 26, 0.143);
  // Sleeves hang from the arm and belly out toward the cuff.
  for (const [sh, el, hd] of [
    [J[SHOULDER_L], J[ELBOW_L], J[HAND_L]],
    [J[SHOULDER_R], J[ELBOW_R], J[HAND_R]],
  ]) {
    if (robed) {
      // Long sleeves of the same cloth, widening and sagging toward the cuff.
      const parts: [P3, P3, number, number, number][] = [
        [sh, el, 6, 0.08, 0.092],
        [el, hd, 9, 0.092, 0.13],
      ];
      let row = 0;
      for (const [A, Bj, count, r0, r1] of parts) {
        const d = norm(sub(Bj, A)),
          [u, w] = across(d, up);
        for (let i = 0; i < count; i++) {
          const f = i / (count - 1),
            sag = A === el ? 0.1 * f * f : 0;
          cloth(
            add(mix(A, Bj, f), v3(0, -sag * s, 0)),
            u,
            w,
            r0 + (r1 - r0) * f,
            r0 + (r1 - r0) * f * 0.85,
            row++,
            14,
            true,
          );
        }
      }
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
          ink,
          0.08,
        );
      continue;
    }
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
  if (lord)
    // Sode: lacquered plates hang over each shoulder, laced in gold.
    for (const [sh, sign] of [
      [J[SHOULDER_L], -1],
      [J[SHOULDER_R], 1],
    ] as const)
      for (let row = 0; row < 5; row++)
        for (let c = -2; c <= 2; c++)
          glyph(
            add(
              sh,
              add(
                add(
                  mul(right, sign * (0.1 + row * 0.02) * s),
                  mul(fwd, c * 0.06 * s),
                ),
                v3(0, (0.05 - row * 0.075) * s, 0),
              ),
            ),
            row === 0 ? "=" : "#",
            row % 2 ? 0xd9a24a : ink,
            0.12,
            1.05,
          );
  // Head: a dome over the collar, eyes toward its facing, then hat or horns.
  const hd = norm(sub(J[HEAD], neck)),
    ref = look.face ? cross(hd, look.face) : right,
    [hr, hf] = across(hd, len(ref) > 1e-3 ? ref : right);
  const base = add(neck, mul(hd, 0.03 * s));
  // The ronin's kasa sits on his shoulders; only a collar shows under it.
  for (let i = 0; i < (robed ? 2 : 10); i++)
    ring(
      add(base, mul(hd, i * 0.044 * s)),
      hr,
      hf,
      0.192 * Math.sqrt(1 - (i / 10) ** 2),
      0.19 * Math.sqrt(1 - (i / 10) ** 2),
      i === 4 ? dark : hero && !robed ? 0x324660 : dark,
      "#/M",
      15,
    );
  // The ronin's eyes are hidden under the brim.
  if (!robed)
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
  if ((hero || echo) && monk) {
    // A white cloth wraps the monk's head and shoulders; prayer beads hang
    // at his chest.
    for (let i = 0; i < 8; i++)
      ring(
        add(base, mul(hd, (0.02 + i * 0.05) * s)),
        hr,
        hf,
        0.215 * Math.sqrt(1 - (i / 9) ** 2) + 0.01,
        0.21 * Math.sqrt(1 - (i / 9) ** 2) + 0.01,
        i === 3 ? 0xd8d2c4 : 0xf2eee2,
        "=~=",
        16,
        0.112,
      );
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      glyph(
        add(
          neck,
          add(
            add(
              mul(right, Math.cos(a) * 0.17 * s),
              mul(fwd, (0.1 + Math.sin(a) * 0.09) * s),
            ),
            v3(0, (-0.12 - 0.1 * Math.max(0, Math.sin(a))) * s, 0),
          ),
        ),
        "o",
        i % 5 ? 0x5a3424 : 0xffd98a,
        0.075,
      );
    }
  } else if ((hero || echo) && shinobi) {
    // A close hood, and a long tail of cloth that streams from its crown.
    for (let i = 0; i < 9; i++)
      ring(
        add(base, mul(hd, (0.02 + i * 0.047) * s)),
        hr,
        hf,
        0.205 * Math.sqrt(1 - (i / 10) ** 2) + 0.008,
        0.2 * Math.sqrt(1 - (i / 10) ** 2) + 0.008,
        i === 2 ? ink : dark,
        "#=M",
        16,
        0.11,
      );
    const crown = add(base, mul(hd, 0.34 * s));
    for (let i = 0; i < 18; i++) {
      const f = i / 17;
      glyph(
        add(
          crown,
          add(
            mul(fwd, (-0.08 - 0.62 * f) * s),
            v3(
              (Math.sin(f * 6 + t * 4) * 0.06 * f - dragX * f * f * 0.1) * s,
              (-0.08 - 0.5 * f * f + 0.04 * Math.sin(f * 7 - t * 5)) * s,
              -dragZ * f * f * 0.1 * s,
            ),
          ),
        ),
        i % 3 ? "~" : "=",
        echo ? edge : 0xff7ab8,
        0.1,
      );
    }
  } else if (lord) {
    // Kabuto: a flared neck guard, the bowl, and a golden crescent crest.
    for (let j = 0; j < 4; j++)
      ring(
        add(base, mul(hd, (0.05 - 0.04 * j) * s)),
        hr,
        hf,
        0.24 + 0.05 * j,
        0.24 + 0.05 * j,
        j === 3 ? edge : dark,
        "=#=",
        22 + j * 3,
        0.11,
      );
    for (let i = 0; i < 6; i++)
      ring(
        add(base, mul(hd, (0.2 + i * 0.04) * s)),
        hr,
        hf,
        0.22 - i * 0.025,
        0.22 - i * 0.025,
        i === 0 ? edge : ink,
        "#=",
        18,
        0.11,
      );
    for (const sign of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const f = i / 8;
        glyph(
          add(
            base,
            add(
              add(
                mul(hr, sign * (0.05 + 0.3 * f) * s),
                mul(hd, (0.34 + 0.32 * f * f) * s),
              ),
              mul(hf, 0.17 * s),
            ),
          ),
          f > 0.8 ? "^" : "/",
          0xffd36a,
          0.13,
          1.6,
        );
      }
  } else if (bow) {
    // A ragged hood that hangs past the shoulders.
    for (let i = 0; i < 7; i++)
      ring(
        add(base, mul(hd, (0.04 + i * 0.05) * s)),
        hr,
        hf,
        0.23 * Math.sqrt(1 - (i / 8) ** 2) + 0.02,
        0.22 * Math.sqrt(1 - (i / 8) ** 2) + 0.02,
        i === 0 ? edge : ink,
        "/=\\",
        16,
        0.112,
      );
  } else if (hero || echo) {
    // The kasa: a flat woven disc a little narrower than the shoulders, with a
    // gold rim, a dark crown and a white crest. It rests just above the
    // shoulders, tipped a little toward the camera so the whole disc shows.
    const tip = norm(add(hd, v3(0, 0, 0.12))),
      [ku, kw] = across(tip, hr),
      disc = add(base, mul(tip, 0.2 * s)),
      R = 0.33,
      step = 0.042,
      cells = Math.floor(R / step);
    // A doubled gold rim reads as one bright line round the brim.
    for (const r of [R, R - 0.018])
      ring(
        disc,
        ku,
        kw,
        r,
        r,
        hero ? 0xffd36a : edge,
        "=-",
        Math.round(110 * r),
        0.09,
        2,
      );
    // Woven straw: grey crosses on black laid flat in the hat's plane, as a
    // grid rather than rings so it reads as a surface, not a stack of bands.
    for (let a = -cells; a <= cells; a++)
      for (let c = -cells; c <= cells; c++) {
        const x = a * step,
          z = c * step,
          d = (x * x + z * z) / (R - 0.03) ** 2;
        if (d > 1) continue;
        const cross = (a + c) & 1;
        glyph(
          add(
            disc,
            add(
              add(mul(ku, x * s), mul(kw, z * s)),
              // Crosses ride just above the black so they are not covered.
              mul(tip, (0.035 * (1 - d) + (cross ? 0.015 : 0)) * s),
            ),
          ),
          cross ? "+" : "@",
          cross ? ink : dark,
          cross ? 0.08 : 0.11,
          cross ? 0.95 : 1,
        );
      }
    // The crown: a small dark dome, and the crest curled on top of it.
    for (let i = 0; i < 3; i++)
      ring(
        add(disc, mul(tip, (0.05 + 0.025 * i) * s)),
        ku,
        kw,
        0.11 - 0.03 * i,
        0.11 - 0.03 * i,
        dark,
        "@#",
        12 - 3 * i,
        0.11,
      );
    const crown = add(disc, mul(tip, 0.12 * s));
    for (let i = 0; i < 9; i++) {
      const a = i * 0.8,
        r = 0.02 + 0.01 * i;
      glyph(
        add(
          crown,
          add(mul(ku, Math.cos(a) * r * s), mul(kw, Math.sin(a) * r * s)),
        ),
        i < 3 ? "@" : "S",
        0xffffff,
        0.14,
        1.7,
      );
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
  if (armed(role) && monk) {
    // Bo staff: a long pole held through the sword hand, capped in iron.
    const hand = J[HAND_R],
      bd = norm(blade);
    for (let i = 0; i <= 30; i++) {
      const f = -0.85 + (i / 30) * 1.95,
        cap = i < 2 || i > 28;
      glyph(
        add(hand, mul(bd, f * s)),
        cap ? "#" : "|",
        cap ? 0xb8c0c8 : 0xb08a5a,
        0.12,
        cap ? 1.2 : 0.95,
      );
    }
  } else if (armed(role) && shinobi) {
    // Twin tanto: a short straight blade forward in the right hand, the
    // left one held reversed along the forearm.
    const tanto = (hand: P3, d: P3) => {
      for (let i = 0; i < 3; i++)
        glyph(add(hand, mul(d, (-0.1 + i * 0.045) * s)), "#", dark, 0.11);
      glyph(add(hand, mul(d, 0.05 * s)), "=", accent, 0.11);
      for (let i = 0; i < 9; i++)
        glyph(add(hand, mul(d, (0.09 + (i / 8) * 0.36) * s)), "/", edge, 0.12);
    };
    tanto(J[HAND_R], norm(blade));
    tanto(J[HAND_L], norm(sub(J[ELBOW_L], J[HAND_L])));
  } else if (bow) {
    // A tall bow in the left hand, upright across the line of fire. Drawn,
    // its string runs from both tips back to the right hand.
    const hand = J[HAND_L],
      pull = clamp(look.draw ?? 0, 0, 1),
      tip = (sign: number) =>
        add(hand, add(mul(up, sign * 0.62 * s), mul(fwd, -0.1 * s)));
    for (let i = 0; i <= 18; i++) {
      const f = i / 18 - 0.5,
        bulge = 0.16 * (1 - 4 * f * f);
      glyph(
        add(hand, add(mul(up, f * 1.24 * s), mul(fwd, bulge * s))),
        Math.abs(f) > 0.42 ? "(" : "|",
        0x9a7a52,
        0.11,
      );
    }
    for (const sign of [-1, 1]) {
      const from = tip(sign),
        to = pull > 0.05 ? J[HAND_R] : mix(tip(-1), tip(1), 0.5);
      for (let i = 1; i < 7; i++)
        glyph(mix(from, to, i / 7), ".", edge, 0.07, 1.2);
    }
    if (pull > 0.05)
      for (let i = 0; i < 9; i++)
        glyph(
          add(J[HAND_R], mul(fwd, (i / 8) * 0.72 * s)),
          i === 8 ? ">" : "-",
          i === 8 ? accent : 0xd9e2d0,
          0.1,
          1.3,
        );
  } else if (armed(role)) {
    // Katana: wrapped hilt, guard, then a long edge with a slight curve.
    // The daimyo's nodachi is half again as long and glows at the edge.
    const hand = J[HAND_R],
      bd = norm(blade),
      [bu] = across(bd, up),
      length = lord ? 1.45 : 0.95;
    for (let i = 0; i < 6; i++)
      glyph(add(hand, mul(bd, (-0.18 + i * 0.045) * s)), "#", dark, 0.12);
    for (const j of [-1, 0, 1])
      glyph(
        add(hand, add(mul(bd, 0.08 * s), mul(bu, j * 0.05 * s))),
        "=",
        accent,
        0.11,
      );
    const n = lord ? 34 : 24;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      glyph(
        add(
          hand,
          add(mul(bd, (0.12 + f * length) * s), mul(bu, 0.05 * f * f * s)),
        ),
        "/",
        lord && i % 3 === 0 ? 0xff6a4a : edge,
        0.127,
        lord ? 1.25 : 1,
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
  if (look.aura && !dissolve)
    cloak(b, J, look.aura, t, s, look.auraK ?? 1, look.low);
}
